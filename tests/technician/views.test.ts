import { describe, expect, it } from "vitest";
import { customerMachineView, stopView, technicianMachineView } from "@/components/technician/build";
import { TODAY } from "@/lib/clock";
import { getStop, getMachine, stopsOn } from "@/lib/data";

const INTERNAL = /EQ-\d|CLI-\d|411LY|CT-(IDF|LY)|PLAN-\d|INT-IDF|LY26-|\bE\d{3}\b/;

describe("technician screens", () => {
  it("says whether each machine of the week is still under warranty, from the engine", () => {
    for (const stop of stopsOn(TODAY)) {
      const machine = getMachine(stop.machineId)!;
      const { warranty } = technicianMachineView(machine, null);
      if (!machine.installedOn) expect(warranty.status, stop.id).toBe("unknown");
      else if (warranty.status !== "unknown") expect(warranty.endsOn > TODAY, stop.id).toBe(warranty.status === "running");
    }
  });

  it("shows PLAN-2026-0012 with the customer's own words and the pump to bring", () => {
    const view = stopView(getStop("PLAN-2026-0012")!);
    expect(view.customer).toBe("Grand Hôtel des Voyageurs Sud 49");
    expect(view.customerWords).toBe("la machine à glaçons fait de l'eau au lieu de glaçons");
    expect(view.machine?.name.en).toBe("Ice machine");
    expect(view.partToBring?.name.en).toBe("Drain pump Frigonord 128");
  });

  it("lists the day's stops of the two demo technicians", () => {
    expect(stopsOn(TODAY, "E097").map((s) => s.id)).toContain("PLAN-2026-0012");
    expect(stopsOn(TODAY, "E085").map((s) => s.id)).toContain("PLAN-2026-0064");
  });

  it("gives the customer no price, history or internal code", () => {
    for (const stop of stopsOn(TODAY)) {
      const machine = getMachine(stop.machineId)!;
      const text = JSON.stringify(customerMachineView(machine));
      expect(text, stop.id).not.toMatch(INTERNAL);
      expect(text, stop.id).not.toMatch(/price|€|history|Report/i);
    }
  });

  it("gives the technician the history and the parts in human words", () => {
    const machine = getMachine(getStop("PLAN-2026-0064")!.machineId)!;
    const view = technicianMachineView(machine, "E085");
    expect(view.contract.en).toBe("Essentiel contract");
    // Reference case: 41 months old, Polarys covers 24, so the warranty has ended.
    expect(view.warranty).toMatchObject({ status: "ended", manufacturer: "Polarys" });
    expect(view.history.length).toBeGreaterThan(0);
    expect(JSON.stringify(view.history.map((v) => [v.reason, v.outcome, v.parts]))).not.toMatch(INTERNAL);
  });
});
