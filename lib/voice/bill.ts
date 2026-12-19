import "server-only";
import { contractsOfCustomer, getContract, getMachine, getPart } from "@/lib/data";
import { calculateInvoice } from "@/lib/engine/invoice";
import { isRunning } from "@/lib/engine/rules";
import type { Invoice, Machine, Part, Report, Stop } from "@/lib/types";

/** The engine's invoice for a report, with everything it needs from Brévane's data. */
export function billReport(stop: Stop, report: Pick<Report, "machineId" | "outcome" | "durationMin" | "parts">): Invoice {
  const machine = report.machineId ? getMachine(report.machineId) : null;
  // Machine unknown: the engine applies the customer's contract and flags it.
  const contract = machine
    ? machine.contractId ? getContract(machine.contractId) : null
    : (contractsOfCustomer(stop.customerId).find((c) => isRunning(c, stop.date)) ?? null);
  const parts = report.parts.flatMap((p) => (p.ref ? (getPart(p.ref) ?? []) : []));
  return calculateInvoice({ stop, report, machine, contract, parts });
}

const SAMPLE: Part = { ref: "SAMPLE", name: "Sample", frenchName: "Sample", family: "", brand: null, purchasePrice: 1, salePrice: 1, stockParis: 0, stockLyon: 0 };

/** Whether the time spent, or the parts, change what this customer pays. Asked to the engine itself, so the two never disagree. */
export function billedTo(stop: Stop, machine: Machine): { labour: boolean; parts: boolean } {
  const contract = machine.contractId ? getContract(machine.contractId) : null;
  const total = (durationMin: number, parts: Report["parts"] = []) =>
    calculateInvoice({ stop, report: { outcome: "resolved", durationMin, parts }, machine, contract, parts: [SAMPLE] }).totalExclVat;
  return { labour: total(60) !== total(120), parts: total(60) !== total(60, [{ ref: SAMPLE.ref, quote: "", quantity: 1 }]) };
}
