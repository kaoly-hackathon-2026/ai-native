import { describe, expect, it } from "vitest";
import { calculateInvoice } from "@/lib/engine/invoice";
import { chooseSuggestion } from "@/lib/engine/suggestion";
import { checkWarranty } from "@/lib/engine/warranty";
import { contractsOfCustomer, getContract, getCustomer, getMachine, getPart, getStop, visitsOfCustomer } from "@/lib/data";
import type { Part, Report, Stop } from "@/lib/types";

const report = (durationMin: number, ref: string): Report => ({
  transcript: "", machineId: null, outcome: "resolved", durationMin, parts: [{ ref, quote: ref, quantity: 1 }], nextStep: null, question: null,
});

function invoiceFor(stop: Stop, durationMin: number, ref: string) {
  const machine = getMachine(stop.machineId);
  const contract = machine?.contractId ? getContract(machine.contractId) : null;
  return calculateInvoice({ stop, report: report(durationMin, ref), machine, contract, parts: [getPart(ref)!] });
}

describe("reference cases (docs/work-packages/contract.md)", () => {
  it("LY26-3228: the €718 compressor billed €86, owed €804.11", () => {
    const invoice = calculateInvoice({
      stop: { id: "LY26-3228", date: "2026-07-27", branch: "Lyon", type: "return" },
      report: report(55, "COMP-KAL-114"),
      machine: null,
      contract: null,
      parts: [getPart("COMP-KAL-114")!],
    });
    expect(invoice.lines.map((l) => l.total)).toEqual([86, 718.11]);
    expect(invoice.totalExclVat).toBe(804.11);
    expect(invoice.vat).toBe(160.82);
    expect(invoice.totalInclVat).toBe(964.93);
    expect(invoice.covered.map((l) => l.label)).toEqual(["Travel"]);
    expect(invoice.toCheck).toHaveLength(1);
  });

  it("PLAN-2026-0012: ice machine pump, €176.03, and a replacement to suggest", () => {
    const stop = getStop("PLAN-2026-0012")!;
    expect(invoiceFor(stop, 45, "POMPE-FRI-128").totalExclVat).toBe(176.03);
    const machine = getMachine(stop.machineId)!;
    const suggestion = chooseSuggestion({ machine, customer: getCustomer(stop.customerId)!, contracts: contractsOfCustomer(stop.customerId), visits: visitsOfCustomer(stop.customerId) });
    expect(suggestion?.kind).toBe("replacement");
    expect(suggestion?.reason).toMatch(/^3 breakdowns in the last 12 months on a machine installed 18 years ago\.$/);
  });

  it("PLAN-2026-0064: return labour covered by Essentiel, €55.78, warranty expired at 41 months", () => {
    const stop = getStop("PLAN-2026-0064")!;
    const invoice = invoiceFor(stop, 40, "ELECV-POL-107");
    expect(invoice.totalExclVat).toBe(55.78);
    expect(invoice.covered.map((l) => l.label)).toEqual(["Travel", "Labour, 1 h"]);
    expect(invoice.toCheck).toEqual([]);
    const warranty = checkWarranty({ machine: getMachine(stop.machineId)!, part: getPart("ELECV-POL-107")!, date: stop.date });
    expect(warranty.eligible).toBe(false);
    expect(warranty.reason).toContain("41 months old");
  });
});

const part = (ref: string, family: string): Part => ({ ref, name: ref, frenchName: ref, family, brand: null, purchasePrice: 100, salePrice: 200, stockParis: 0, stockLyon: 0 });

describe("rules", () => {
  const stop = { id: "S", date: "2026-11-02", branch: "Paris" as const, type: "breakdown" as const };
  it("bills labour per started half-hour with one hour minimum", () => {
    const hours = (durationMin: number) => calculateInvoice({ stop, report: { outcome: "resolved", durationMin, parts: [] }, machine: null, contract: null, parts: [] }).lines[1]!.quantity;
    expect([10, 60, 61, 90, 91].map(hours)).toEqual([1, 1, 1.5, 1.5, 2]);
  });
  it("never guesses an unknown duration or part", () => {
    const invoice = calculateInvoice({ stop, report: { outcome: "resolved", durationMin: null, parts: [{ ref: null, quote: "la petite pièce", quantity: 1 }] }, machine: null, contract: null, parts: [] });
    expect(invoice.lines.map((l) => l.label)).toEqual(["Travel"]);
    expect(invoice.toCheck).toHaveLength(3);
  });
  it("refuses warranties on consumables and machines without a date", () => {
    const machine = getMachine(getStop("PLAN-2026-0064")!.machineId)!;
    expect(checkWarranty({ machine, part: part("JOINT-UNI-100", "JOINT"), date: "2026-12-01" }).reason).toMatch(/consumable/);
    expect(checkWarranty({ machine: { ...machine, installedOn: null }, part: part("X", "COMP"), date: "2026-12-01" }).reason).toMatch(/no installation date/);
    const fresh = checkWarranty({ machine: { ...machine, brand: "Kalda", installedOn: "2026-03-10" }, part: part("X", "COMP"), date: "2026-11-30" });
    expect(fresh).toMatchObject({ eligible: true, endsOn: "2027-03-10", claimBefore: "2027-01-29", expectedAmount: 165 });
  });
});
