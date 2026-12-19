import "server-only";
import { TODAY } from "@/lib/clock";
import { CONSUMABLE_FAMILIES } from "@/lib/engine/rules";
import { checkWarranty } from "@/lib/engine/warranty";
import { allParts, allStops, contractsOfCustomer, getContract, getCustomer, getMachine, getPart, vanStock, visitsOfCustomer, visitsOfMachine } from "@/lib/data";
import type { Branch, Machine, Outcome, Stop, VisitType } from "@/lib/types";
import type { CustomerMachineView, MachineView, MachineWarranty, PartPlace, StopView, TechnicianMachineView, Words } from "./views";

const REASON: Record<VisitType, Words> = {
  breakdown: { en: "Breakdown", fr: "Panne" },
  return: { en: "Return visit", fr: "Retour" },
  preventive: { en: "Preventive visit", fr: "Visite préventive" },
  leak_check: { en: "Leak check", fr: "Contrôle d'étanchéité" },
  installation: { en: "Installation", fr: "Installation" },
  quote_visit: { en: "Visit before a quote", fr: "Visite avant devis" },
};

const OUTCOME: Record<Outcome, Words> = {
  resolved: { en: "Fixed", fr: "Réparé" },
  part_needed: { en: "Part needed", fr: "Pièce à commander" },
  unresolved: { en: "Not fixed", fr: "Non résolu" },
  quote_needed: { en: "Quote needed", fr: "Devis à faire" },
  customer_absent: { en: "Customer absent", fr: "Client absent" },
};

const MACHINE: Record<string, string> = {
  "Cold room": "Chambre froide positive",
  "Freezer room": "Chambre froide négative",
  "Blast chiller": "Cellule de refroidissement",
  "Refrigerated display": "Vitrine réfrigérée",
  "Ice machine": "Machine à glaçons",
  "Refrigerated cabinet": "Armoire réfrigérée",
  "Hood dishwasher": "Lave-vaisselle à capot",
  "Refrigerated prep table": "Saladette",
  "Condensing unit": "Groupe de condensation",
  "Combi oven": "Four mixte",
  "Extraction hood": "Hotte d'extraction",
  "Range cooker": "Fourneau",
};

const PLACE: Record<string, string> = {
  yard: "cour",
  counter: "comptoir",
  cellar: "cave",
  "prep kitchen": "laboratoire",
  "dining room": "salle",
  basement: "sous-sol",
  storeroom: "réserve",
  roof: "toit",
  "back of shop": "arrière-boutique",
  kitchen: "cuisine",
};

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function machineView(machine: Machine): MachineView {
  return {
    token: machine.token,
    name: { en: machine.type, fr: MACHINE[machine.type] ?? machine.type },
    brand: machine.brand,
    model: machine.model,
    place: { en: capitalise(machine.location), fr: capitalise(PLACE[machine.location] ?? machine.location) },
    installedYear: machine.installedOn ? Number(machine.installedOn.slice(0, 4)) : null,
  };
}

export function partPlace(ref: string, branch: Branch, technicianId: string | null): PartPlace | null {
  const part = getPart(ref);
  if (!part) return null;
  return {
    name: { en: part.name, fr: part.frenchName },
    inVan: technicianId ? vanStock(technicianId, ref) : 0,
    warehouse: branch === "Paris" ? part.stockParis : part.stockLyon,
    otherBranch: branch === "Paris" ? part.stockLyon : part.stockParis,
    otherBranchName: branch === "Paris" ? "Lyon" : "Paris",
  };
}

/** The customer's words: those of the call behind a return visit, or of the machine's last request. */
function customerWords(stop: Stop) {
  const history = visitsOfCustomer(stop.customerId);
  const origin = stop.originId ? history.find((visit) => visit.id === stop.originId) : null;
  if (origin?.frenchSymptom) return origin.frenchSymptom;
  if (stop.type !== "breakdown") return null;
  return history.find((visit) => visit.machineId === stop.machineId && visit.frenchSymptom)?.frenchSymptom ?? null;
}

function partToBring(stop: Stop): PartPlace | null {
  const place = stop.expectedPart ? partPlace(stop.expectedPart, stop.branch, stop.technicianId) : null;
  if (!place) return null;
  // The dispatch note says "Pièce … reçue" when the part came in for this return visit.
  return { ...place, arrivedForThisJob: stop.status !== "waiting_for_part" && /reçue/i.test(stop.frenchNote) };
}

export function stopView(stop: Stop): StopView {
  const customer = getCustomer(stop.customerId);
  const machine = getMachine(stop.machineId);
  const address = customer ? `${customer.address}, ${customer.postcode} ${customer.city}` : "";
  return {
    id: stop.id,
    slot: stop.slot,
    urgent: stop.priority === "P1",
    reason: REASON[stop.type],
    customer: customer?.name ?? "",
    address,
    directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`,
    machine: machine ? machineView(machine) : null,
    customerWords: customerWords(stop),
    partToBring: partToBring(stop),
  };
}

/** What a customer sees after scanning: their machine and its next visit. No price, history or internal code. */
export function customerMachineView(machine: Machine): CustomerMachineView {
  const next = allStops()
    .filter((stop) => stop.machineId === machine.id && stop.date >= TODAY)
    .sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot))[0];
  return {
    machine: machineView(machine),
    customer: getCustomer(machine.customerId)?.name ?? "",
    nextVisit: next ? { date: next.date, slot: next.slot } : null,
  };
}

function contractWords(machine: Machine): Words {
  const contract = machine.contractId ? getContract(machine.contractId) : null;
  if (contract?.status === "active") return { en: `${contract.plan} contract`, fr: `Contrat ${contract.plan}` };
  const lapsed = contractsOfCustomer(machine.customerId).find((c) => c.status === "lapsed");
  if (lapsed) return { en: `No contract. ${lapsed.plan} lapsed`, fr: `Sans contrat. ${lapsed.plan} échu` };
  return { en: "No contract", fr: "Sans contrat" };
}

/**
 * The machine's parts warranty today. The engine judges one part at a time, so it is asked about a part of the
 * machine's own brand that is not a consumable: the answer then only depends on the machine.
 */
function machineWarranty(machine: Machine): MachineWarranty {
  const manufacturer = machine.brand;
  const sample = allParts().find((part) => part.brand === manufacturer && !CONSUMABLE_FAMILIES.has(part.family));
  if (!sample) return { status: "unknown", manufacturer, reason: "not_in_memo" };
  const warranty = checkWarranty({ machine, part: sample, date: TODAY });
  if (warranty.eligible && warranty.endsOn) return { status: "running", manufacturer, endsOn: warranty.endsOn };
  if (warranty.endsOn) return { status: "ended", manufacturer, endsOn: warranty.endsOn };
  return { status: "unknown", manufacturer, reason: machine.installedOn ? "not_in_memo" : "no_installation_date" };
}

/** What the technician sees after scanning: history, contract, parts. Asked for only once the technician view is chosen. */
export function technicianMachineView(machine: Machine, technicianId: string | null): TechnicianMachineView {
  const branch = getCustomer(machine.customerId)?.branch ?? "Paris";
  const history = visitsOfMachine(machine.id);
  const refs = [...new Set(history.flatMap((visit) => visit.parts))];
  return {
    contract: contractWords(machine),
    warranty: machineWarranty(machine),
    history: history.slice(0, 6).map((visit) => ({
      date: visit.date,
      reason: REASON[visit.type],
      outcome: OUTCOME[visit.outcome],
      frenchReport: visit.frenchReport,
      parts: visit.parts.flatMap((ref) => {
        const part = getPart(ref);
        return part ? [{ en: part.name, fr: part.frenchName }] : [];
      }),
    })),
    usualParts: refs.slice(0, 3).flatMap((ref) => {
      const part = getPart(ref);
      const place = partPlace(ref, branch, technicianId);
      return part && place ? [{ ...place, underWarranty: checkWarranty({ machine, part, date: TODAY }).eligible }] : [];
    }),
  };
}
