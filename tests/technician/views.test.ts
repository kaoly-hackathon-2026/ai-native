import { describe, expect, it } from "vitest";
import { customerMachineView, stopView, technicianMachineView } from "@/components/technician/build";
import { stopsLeft } from "@/components/technician/views";
import { TODAY } from "@/lib/clock";
import { getStop, getMachine, stopsOn } from "@/lib/data";

const INTERNAL = /EQ-\d|CLI-\d|411LY|CT-(IDF|LY)|PLAN-\d|INT-IDF|LY26-|\bE\d{3}\b/;

describe("technician screens", () => {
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

  it("keeps the stop on screen after its report is saved, until the technician moves on", () => {
    const stops = [{ id: "a" }, { id: "b" }, { id: "c" }];
    const ids = (reported: string[], reporting: string | null) => stopsLeft(stops, new Set(reported), reporting).map((s) => s.id);
    expect(ids(["a"], "a")).toEqual(["a", "b", "c"]);
    expect(ids(["a"], null)).toEqual(["b", "c"]);
    expect(ids(["a", "b", "c"], "c")).toEqual(["c"]);
    expect(ids(["a", "b", "c"], null)).toEqual([]);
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
    expect(view.history.length).toBeGreaterThan(0);
    expect(JSON.stringify(view.history.map((v) => [v.reason, v.outcome, v.parts]))).not.toMatch(INTERNAL);
  });
});
