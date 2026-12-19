import { describe, expect, it } from "vitest";
import roads from "@/app-data/replay-routes.json";
import { replayVisits } from "@/lib/replay/day";
import { CLOSES, endOf, makeVans, vanAt, type Roads } from "@/lib/replay/timeline";

const visits = replayVisits();
const vans = makeVans(visits, roads as unknown as Roads);

describe("the vans", () => {
  it("finish every visit by the end of the day", () => {
    expect(visits.every((v) => endOf(v) <= CLOSES)).toBe(true);
  });

  it("take every signed visit, one van per technician", () => {
    expect(vans).toHaveLength(28);
    expect(vans.flatMap((v) => v.legs)).toHaveLength(visits.filter((v) => v.van).length);
  });

  it("reach each stop without driving back in time", () => {
    for (const van of vans) {
      van.legs.forEach((leg, i) => {
        expect(leg.arrives).toBeGreaterThan(leg.leaves);
        if (i > 0) expect(leg.leaves).toBeGreaterThanOrEqual(van.legs[i - 1]!.arrives);
        const { at, visitId } = vanAt(van, leg.arrives);
        const end = leg.path.at(-1)!;
        expect(visitId).toBe(leg.visitId);
        expect(Math.hypot(at[0] - end[0], at[1] - end[1])).toBeLessThan(0.0005);
      });
    }
  });
});
