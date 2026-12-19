import { describe, expect, it } from "vitest";
import { machineWarranty, stopView, warrantyOfReport } from "@/components/technician/build";
import { getMachine, getStop } from "@/lib/data";
import type { Report } from "@/lib/types";

const fitted = (machineId: string, ref: string): Pick<Report, "machineId" | "parts"> => ({ machineId, parts: [{ ref, quote: "", quantity: 1 }] });

describe("technician screen plugged into the engine", () => {
  it("suggests replacing the 2008 ice machine of PLAN-2026-0012", () => {
    const suggestion = stopView(getStop("PLAN-2026-0012")!).suggestion;
    expect(suggestion?.kind).toBe("replacement");
    expect(suggestion?.reason).toMatch(/^3 breakdowns in the last 12 months on a machine installed 18 years ago/);
  });

  it("finds the warranty on the water valve of PLAN-2026-0064 expired, at 41 months", () => {
    const stop = getStop("PLAN-2026-0064")!;
    const warranty = warrantyOfReport(stop, fitted(stop.machineId, "ELECV-POL-107"));
    expect(warranty?.eligible).toBe(false);
    expect(warranty?.reason).toMatch(/^Expired: .* 41 months old/);
  });

  it("checks no warranty when no catalogue part was fitted, or the machine is not the customer's", () => {
    const stop = getStop("PLAN-2026-0064")!;
    expect(warrantyOfReport(stop, { machineId: stop.machineId, parts: [{ ref: null, quote: "la pièce", quantity: 1 }] })).toBeNull();
    const elsewhere = getStop("PLAN-2026-0012")!.machineId;
    expect(warrantyOfReport(stop, fitted(elsewhere, "ELECV-POL-107"))).toBeNull();
  });

  it("dates the end of a machine's warranty from its installation", () => {
    const machine = getMachine(getStop("PLAN-2026-0064")!.machineId)!;
    const warranty = machineWarranty(machine)!;
    expect(warranty.manufacturer).toBe(machine.brand);
    expect(warranty.running).toBe(false);
    expect(warranty.endsOn > machine.installedOn!).toBe(true);
  });
});
