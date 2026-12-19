import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { areaOf, nearestColleague } from "@/lib/trips/nearest";
import type { TripCheck } from "@/lib/trips/types";

const file = JSON.parse(readFileSync("app-data/trip-checks.json", "utf8")) as { parisReturns: number; checks: TripCheck[] };
const stops = JSON.parse(readFileSync("app-data/stops.json", "utf8")) as { id: string; type: string; originId: string | null }[];

describe("trip checks", () => {
  it("matches the figure in docs/key-figures.md", () => {
    expect(file.parisReturns).toBe(75);
    expect(file.checks).toHaveLength(23);
    expect(file.checks.filter((c) => c.invoiceNumber)).toHaveLength(15);
    expect(readFileSync("docs/key-figures.md", "utf8")).toContain("**23 of 75**");
  });

  it("only flags scheduled returns, and the earlier return belongs to the same job", () => {
    for (const check of file.checks) {
      const stop = stops.find((s) => s.id === check.stopId);
      expect(stop?.type, check.stopId).toBe("return");
      expect(stop?.originId).toBe(check.originId);
      expect(check.outcome).toBe("resolved");
    }
  });

  it("includes the Essentiel reference case, invoiced", () => {
    const check = file.checks.find((c) => c.stopId === "PLAN-2026-0064");
    expect(check).toMatchObject({ earlierVisitId: "INT-IDF-2026-17831", earlierDate: "2026-11-23", invoiceNumber: "FA2026-013610" });
  });

});

describe("part in another van", () => {
  const colleague = (technicianId: string, postcode: string, city = "Paris") => ({ technicianId, units: 1, postcode, city });

  it("names the district in Paris and Lyon, the town elsewhere", () => {
    expect(areaOf("75011", "Paris")).toBe("the 11th");
    expect(areaOf("75001", "Paris")).toBe("the 1st");
    expect(areaOf("69003", "Lyon")).toBe("the 3rd");
    expect(areaOf("92230", "Gennevilliers")).toBe("Gennevilliers");
  });

  it("takes the nearest postcode, same département first", () => {
    expect(nearestColleague("75012", [colleague("E070", "93100", "Montreuil"), colleague("E065", "75011"), colleague("E050", "75017")])).toMatchObject({ technicianId: "E065", area: "the 11th" });
    expect(nearestColleague("75012", [])).toBeNull();
  });
});
