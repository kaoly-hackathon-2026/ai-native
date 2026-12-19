import { describe, expect, it } from "vitest";
import roads from "@/app-data/replay-routes.json";
import { prepareDay, tonesAt, totalAt } from "@/components/demo/day";
import { euros } from "@/lib/format";
import { dayTotals, replayVisits } from "@/lib/replay/day";
import { clockAt, FILM_LENGTH, momentAt, PHONE, STARTS } from "@/lib/replay/film";
import { filmFacts, FOCUS } from "@/lib/replay/story";
import { CLOSES, OPENS, type Roads } from "@/lib/replay/timeline";

const visits = replayVisits();
const facts = filmFacts(visits);
const day = prepareDay(visits, roads as unknown as Roads, facts);

describe("the amounts the film shows", () => {
  it("are the compressor's: €86 billed, €718 never billed, €804.11 from our engine", () => {
    const { focus } = facts;
    expect(focus.id).toBe("LY26-3228");
    expect([focus.city, focus.van]).toEqual(["Givors", "LMA"]);
    expect(euros(focus.invoiced)).toBe("€86");
    expect(euros(Math.round(focus.lost))).toBe("€718");
    expect(euros(focus.engine)).toBe("€804.11");
    expect(focus.sent).toEqual([{ label: "Labour, 1 h", total: 86 }]);
    expect(focus.missing.map((l) => l.total)).toEqual([718.11]);
    expect(focus.lines.reduce((sum, l) => sum + l.total, 0)).toBeCloseTo(focus.engine, 2);
    expect(focus.lateDays).toBe(8);
  });

  it("are the day's: €1,690 never billed in Lyon, €0 in Paris", () => {
    expect(euros(Math.round(facts.lyon.lost))).toBe("€1,690");
    expect(facts.lyon.lost).toBe(dayTotals(visits).lost);
    expect(euros(facts.paris.lost)).toBe("€0");
    expect([facts.lyon.vans, facts.lyon.visits, facts.paris.visits]).toEqual([6, 24, 82]);
  });
});

describe("the film", () => {
  it("lasts under a minute, and its clock runs from 8:00 to 18:00 without going back", () => {
    expect(FILM_LENGTH).toBeLessThan(60);
    let last = OPENS;
    for (let s = 0; s <= FILM_LENGTH; s += 0.05) {
      const minute = clockAt(s, day.times);
      expect(minute).toBeGreaterThanOrEqual(last - 1e-6);
      last = minute;
    }
    expect([clockAt(0, day.times), clockAt(FILM_LENGTH, day.times)]).toEqual([OPENS, CLOSES]);
  });

  it("shows the repair lost, then billed, then every Lyon repair billed by the end", () => {
    const tone = (s: number) => tonesAt(s, day, false)[FOCUS];
    expect(tone(STARTS[2]! + 8)).toBe("lost");
    expect(tone(STARTS[3]! + totalAt(day.lineCount) + 0.1)).toBe("kept");
    expect(tone(STARTS[3]! + PHONE)).toBe("lost");
    const end = tonesAt(FILM_LENGTH, day, false);
    expect(visits.filter((v) => v.branch === "Lyon").every((v) => end[v.id] === "kept")).toBe(true);
    expect(momentAt(FILM_LENGTH).id).toBe("end");
  });
});
