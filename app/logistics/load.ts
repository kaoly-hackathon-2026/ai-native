import "server-only";
import { getCustomer, getMachine, getPart, getTechnician, stopsOn, visitsOfCustomer } from "@/lib/data";
import { whereIs } from "@/lib/parts/where";
import { predictParts } from "@/lib/parts/predict";
import { WAREHOUSE } from "@/lib/planning/plan";
import { colleagueWithPart } from "@/lib/trips/checks";
import type { Branch, Stop } from "@/lib/types";

/**
 * What each van must carry tomorrow, part by part, each traced to a visit. Calculated here, never by a model:
 * the known needs of return visits, then the parts model's most likely part for a breakdown whose words we have.
 */

/** Where the clerk takes the part from. */
export type LoadPlace = "in_van" | "warehouse" | "colleague" | "other_branch" | "to_order";

export interface LoadLine {
  ref: string;
  name: { en: string; fr: string };
  /** Known: the visit was planned for this part. Likely: the parts model's first choice from the customer's words. */
  source: "known" | "likely";
  /** For a likely part: the model's probability, from 0 to 1. */
  score: number | null;
  place: LoadPlace;
  /** The colleague who gives a spare unit, or the other branch's warehouse. */
  from: string | null;
  /** The visit this part is for. */
  stopId: string;
  slot: string;
  customer: string;
  urgent: boolean;
}

export interface VanLoad {
  technicianId: string;
  firstName: string;
  branch: Branch;
  stops: { id: string; slot: string; customer: string; city: string; urgent: boolean }[];
  lines: LoadLine[];
}

const OTHER: Record<Branch, Branch> = { Paris: "Lyon", Lyon: "Paris" };

/** The customer's words behind a breakdown: those of the machine's last request in the history. */
function wordsOf(stop: Stop): string | null {
  const history = visitsOfCustomer(stop.customerId);
  const origin = stop.originId ? history.find((visit) => visit.id === stop.originId) : null;
  if (origin?.frenchSymptom) return origin.frenchSymptom;
  return history.find((visit) => visit.machineId === stop.machineId && visit.frenchSymptom)?.frenchSymptom ?? null;
}

/** A likely part is only loaded when the model is fairly sure: below this, the technician's own kit covers the visit. */
const LIKELY_ENOUGH = 0.5;

function partsFor(stop: Stop): { ref: string; source: LoadLine["source"]; score: number | null }[] {
  if (stop.expectedPart) return [{ ref: stop.expectedPart, source: "known", score: null }];
  if (stop.type !== "breakdown") return [];
  const machine = getMachine(stop.machineId);
  const words = wordsOf(stop);
  if (!machine || !words) return [];
  const [best] = predictParts({ symptom: words, type: machine.type, brand: machine.brand });
  return best && best.score >= LIKELY_ENOUGH ? [{ ref: best.ref, source: "likely", score: best.score }] : [];
}

function placeOf(stop: Stop, ref: string): { place: LoadPlace; from: string | null } {
  const stock = whereIs(ref, stop.branch, stop.technicianId);
  if (!stock) return { place: "to_order", from: null };
  if (stock.inVan > 0) return { place: "in_van", from: null };
  // The dispatch note says "Pièce … reçue" when the part came in for this very return visit.
  if (stop.status !== "waiting_for_part" && /reçue/i.test(stop.frenchNote)) return { place: "warehouse", from: WAREHOUSE[stop.branch] };
  const colleague = colleagueWithPart(stop, ref);
  if (colleague) return { place: "colleague", from: colleague.firstName };
  if (stock.inWarehouse > 0) return { place: "warehouse", from: WAREHOUSE[stop.branch] };
  if (stock.inOtherBranch > 0) return { place: "other_branch", from: WAREHOUSE[OTHER[stop.branch]] };
  return { place: "to_order", from: null };
}

/** One van per technician working that day, in the order of the branch then the first name. */
export function vanLoads(date: string): VanLoad[] {
  const byTechnician = Map.groupBy(stopsOn(date), (stop) => stop.technicianId);
  return [...byTechnician].flatMap(([technicianId, stops]) => {
    const technician = getTechnician(technicianId);
    if (!technician) return [];
    const lines = stops.flatMap((stop) => {
      const customer = getCustomer(stop.customerId)?.name ?? "";
      return partsFor(stop).flatMap(({ ref, source, score }) => {
        const part = getPart(ref);
        if (!part) return [];
        return [{ ref, name: { en: part.name, fr: part.frenchName }, source, score, ...placeOf(stop, ref), stopId: stop.id, slot: stop.slot, customer, urgent: stop.priority === "P1" }];
      });
    });
    return [
      {
        technicianId,
        firstName: technician.firstName,
        branch: technician.branch,
        stops: stops.map((stop) => {
          const customer = getCustomer(stop.customerId);
          return { id: stop.id, slot: stop.slot, customer: customer?.name ?? "", city: customer?.city ?? "", urgent: stop.priority === "P1" };
        }),
        lines,
      },
    ];
  });
}
