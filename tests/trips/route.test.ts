import { describe, expect, it } from "vitest";
import { stopView } from "@/components/technician/build";
import { allStops, getStop } from "@/lib/data";

describe("my next stop", () => {
  it("warns on the Essentiel reference case and keeps the stop", () => {
    const view = stopView(getStop("PLAN-2026-0064")!);
    expect(view.mayBeDone).toEqual({ date: "2026-11-23", invoiced: true });
    expect(view.id).toBe("PLAN-2026-0064");
  });

  it("warns on 23 stops of the week, never on Lyon", () => {
    const flagged = allStops().filter((s) => stopView(s).mayBeDone);
    expect(flagged).toHaveLength(23);
    expect(flagged.every((s) => s.branch === "Paris" && s.type === "return")).toBe(true);
  });

  it("only names a colleague when this van lacks the part", () => {
    for (const stop of allStops()) {
      const view = stopView(stop);
      if (view.colleagueWithPart) {
        expect(view.partToBring?.inVan, stop.id).toBe(0);
        expect(view.colleagueWithPart.technicianId).not.toBe(stop.technicianId);
      }
    }
  });
});
