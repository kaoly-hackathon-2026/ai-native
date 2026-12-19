import { describe, expect, it } from "vitest";
import { stopView } from "@/components/technician/build";
import { getStop } from "@/lib/data";
import type { Report } from "@/lib/types";
import { billReport } from "@/lib/voice/bill";

/** A report as the model reads "part replaced, 45 minutes, it works again" on the planned machine. */
const fixedIn45 = (stopId: string, ref: string, quote: string): Report => ({
  transcript: quote,
  machineId: getStop(stopId)!.machineId,
  outcome: "resolved",
  durationMin: 45,
  parts: [{ ref, quote, quantity: 1 }],
  nextStep: null,
  question: null,
});

describe("the report's receipt on the two demo stops", () => {
  it("bills PLAN-2026-0012 at €176.03: one hour of labour and the drain pump, the return trip not billed again", () => {
    const invoice = billReport(getStop("PLAN-2026-0012")!, fixedIn45("PLAN-2026-0012", "POMPE-FRI-128", "la pompe de vidange"));
    expect(invoice.totalExclVat).toBe(176.03);
    expect(invoice.lines.map((line) => line.label)).toEqual(["Labour, 1 h", "Drain pump Frigonord 128"]);
    expect(invoice.covered.map((line) => line.label)).toEqual(["Travel"]);
    expect(invoice.toCheck).toEqual([]);
  });

  it("bills PLAN-2026-0064 at €55.78: the valve only, labour covered by the contract", () => {
    const invoice = billReport(getStop("PLAN-2026-0064")!, fixedIn45("PLAN-2026-0064", "ELECV-POL-107", "l'électrovanne"));
    expect(invoice.totalExclVat).toBe(55.78);
    expect(invoice.lines.map((line) => line.label)).toEqual(["Water inlet valve Polarys 107"]);
    const labour = invoice.covered.find((line) => line.label.startsWith("Labour"))!;
    expect(labour.total).toBe(0);
    expect(labour.rule).toMatch(/^Included in the Essentiel contract/);
  });

  it("tells the report screen which machine was planned, so it can name it", () => {
    const stop = getStop("PLAN-2026-0012")!;
    expect(stopView(stop).machineId).toBe(stop.machineId);
  });
});
