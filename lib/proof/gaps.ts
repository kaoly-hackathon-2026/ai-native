import { contractsOfCustomer, getContract, getMachine, getPart } from "@/lib/data";
import { calculateInvoice, type InvoiceInput } from "@/lib/engine/invoice";
import { isRunning } from "@/lib/engine/rules";
import type { Branch, Invoice, Outcome, Part, VisitType } from "@/lib/types";
import cases from "@/tests/engine/invoice-cases.json";

/** One real invoiced visit drawn by scripts/build_invoice_cases.py, with Brévane's own invoice amount. */
export interface InvoiceCase {
  id: string;
  customerId: string;
  branch: Branch;
  date: string;
  type: VisitType;
  outcome: Outcome;
  durationMin: number | null;
  machineId: string | null;
  parts: { ref: string; quantity: number }[];
  /** As audit_losses.py reads it: a plan, "hors" (no contract) or "inconnu" (machine unknown at a customer with a contract). */
  plan: string;
  invoiced: number;
}

/** Why Brévane's invoice differs from the rules. */
export type Gap = "machine unknown" | "contract ignored" | "labour forgotten" | "part missing from the parts log";
export const GAPS: Gap[] = ["machine unknown", "contract ignored", "labour forgotten", "part missing from the parts log"];

export interface CaseResult {
  c: InvoiceCase;
  invoice: Invoice;
  /** Within €1 of what Brévane invoiced. */
  match: boolean;
  /** Null when it matches, or when no known reason explains the gap. */
  gap: Gap | null;
}

export const invoiceCases = () => cases as InvoiceCase[];

export function inputOf(c: InvoiceCase): InvoiceInput {
  const machine = c.machineId ? getMachine(c.machineId) : null;
  const contract = machine
    ? (machine.contractId ? getContract(machine.contractId) : null)
    : (contractsOfCustomer(c.customerId).find((k) => isRunning(k, c.date)) ?? null);
  return {
    stop: { id: c.id, date: c.date, branch: c.branch, type: c.type },
    report: { outcome: c.outcome, durationMin: c.durationMin, parts: c.parts.map((p) => ({ ref: p.ref, quote: p.ref, quantity: p.quantity })) },
    machine,
    contract,
    parts: c.parts.map((p) => getPart(p.ref)).filter((p): p is Part => p !== null),
  };
}

export const close = (a: number, b: number) => Math.abs(a - b) <= 1;

/** The engine's invoice without any contract: what Brévane bills when it forgets the contract. */
export const uncoveredInvoice = (input: InvoiceInput) =>
  calculateInvoice({ ...input, machine: input.machine && { ...input.machine, contractId: null }, contract: null });

/** Classifies a gap between the engine and Brévane's invoice. Shared by the test and the /proof page. */
export function explain(c: InvoiceCase, input: InvoiceInput): Gap | null {
  // Nobody wrote which machine was repaired: the engine applies the customer's contract and asks, Brévane sometimes did not.
  if (!input.machine) return "machine unknown";
  const withoutContract = uncoveredInvoice(input);
  if (close(withoutContract.totalExclVat, c.invoiced)) return "contract ignored";
  const owed = calculateInvoice(input);
  const labour = owed.lines.filter((l) => l.label.startsWith("Labour")).reduce((sum, l) => sum + l.total, 0);
  if (labour > 0 && close(owed.totalExclVat - labour, c.invoiced)) return "labour forgotten";
  if (c.invoiced > withoutContract.totalExclVat) return "part missing from the parts log";
  return null;
}

/** Runs the engine on every real invoice and classifies each gap. */
export function checkInvoices(list: InvoiceCase[] = invoiceCases()): CaseResult[] {
  return list.map((c) => {
    const input = inputOf(c);
    const invoice = calculateInvoice(input);
    const match = close(invoice.totalExclVat, c.invoiced);
    return { c, invoice, match, gap: match ? null : explain(c, input) };
  });
}
