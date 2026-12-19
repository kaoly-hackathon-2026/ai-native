import { calculateInvoice } from "@/lib/engine/invoice";
import { cents, euros, PLAN_INCLUDES } from "@/lib/engine/rules";
import type { Contract, Machine, Part, Plan } from "@/lib/types";
import type { OverchargedVisit } from "./types";

/** What the engine needs from the data, given by the caller so that this file stays pure. */
export interface CreditLookup {
  machine: (id: string) => Machine | null;
  contract: (id: string) => Contract | null;
  part: (ref: string) => Part | null;
}

/** What the contract includes that the invoice charged anyway, for the letter. */
export type Included = "travel" | "labour" | "parts" | "leak_check";

export interface CreditNote {
  visit: OverchargedVisit;
  plan: Plan;
  /** What the rules say was owed, from calculateInvoice. */
  owedExclVat: number;
  /** Invoiced minus owed. No model gives this amount. */
  creditExclVat: number;
  included: Included[];
}

/**
 * The credit a contract customer is owed on one invoice: what Brévane invoiced minus what calculateInvoice says was owed.
 * Null when the engine cannot price the visit on its own (machine, contract or a part unknown, or anything left to check):
 * then a person looks at it, and no credit note is drafted.
 */
export function creditNoteOf(visit: OverchargedVisit, lookup: CreditLookup): CreditNote | null {
  const machine = lookup.machine(visit.machineId);
  const contract = machine?.contractId ? lookup.contract(machine.contractId) : null;
  if (!machine || !contract) return null;
  const parts = visit.parts.map((p) => lookup.part(p.ref));
  if (parts.some((p) => p === null)) return null;
  const owed = calculateInvoice({
    stop: { id: visit.visitId, date: visit.date, branch: visit.branch, type: visit.type },
    report: { outcome: visit.outcome, durationMin: visit.durationMin, parts: visit.parts.map((p) => ({ ref: p.ref, quote: p.ref, quantity: p.quantity })) },
    machine,
    contract,
    parts: parts as Part[],
  });
  const credit = euros(cents(visit.invoicedExclVat) - cents(owed.totalExclVat));
  if (owed.toCheck.length > 0 || owed.covered.length === 0 || credit < 1) return null;
  const included = new Set<Included>();
  for (const line of owed.covered) {
    if (line.label === "Travel") included.add("travel");
    else if (line.label.startsWith("Labour")) included.add("labour");
    else if (line.label === "Leak check") included.add("leak_check");
    else if (line.label === "Preventive visit" || line.label === "Visit before a quote") continue;
    else included.add("parts");
  }
  // Brévane's invoice can carry a part the parts log does not: on a plan that includes parts, a credit above travel and labour covers parts too.
  const travelAndLabour = owed.covered.filter((l) => l.label === "Travel" || l.label.startsWith("Labour")).reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
  if (PLAN_INCLUDES[contract.plan].parts && credit > travelAndLabour + 1) included.add("parts");
  return { visit, plan: contract.plan, owedExclVat: owed.totalExclVat, creditExclVat: credit, included: [...included] };
}
