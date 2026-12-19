import { describe, expect, it } from "vitest";
import roads from "@/app-data/replay-routes.json";
import { replayVisits } from "@/lib/replay/day";
import { storyOf } from "@/lib/replay/story";
import { CLOSES, endOf, makeFilm, makeVans, momentAt, OPENS, vanAt, type Roads } from "@/lib/replay/timeline";

const visits = replayVisits();
const moments = storyOf(visits);
const film = makeFilm(moments);
const vans = makeVans(visits, roads as unknown as Roads);

describe("the film", () => {
  it("lasts about a minute, from 8 am to 6 pm", () => {
    expect(film.length).toBeGreaterThan(50);
    expect(film.length).toBeLessThan(70);
    expect([film.minuteAt(0), film.minuteAt(film.length)]).toEqual([OPENS, CLOSES]);
  });

  it("reaches the compressor within 20 seconds, then shows it with coldflow.ai", () => {
    const { at, turnsAfter = 0 } = moments.find((m) => m.visitId === "LY26-3228")!;
    const second = film.secondAt(at);
    expect(second).toBeLessThan(20);
    expect(film.minuteAt(second + turnsAfter)).toBe(at);
    expect([film.versionAt(second), film.versionAt(second + turnsAfter)]).toEqual(["happened", "coldflow"]);
  });

  it("stands still on each moment, never runs backwards, and finds its place again from the clock", () => {
    let last = OPENS;
    for (let s = 0; s <= film.length; s += 0.05) {
      const minute = film.minuteAt(s);
      expect(minute).toBeGreaterThanOrEqual(last - 1e-6);
      last = minute;
    }
    for (const m of moments) {
      expect(film.minuteAt(film.secondAt(m.at))).toBe(m.at);
      expect(momentAt(moments, m.at)).toBe(m);
    }
    expect(film.minuteAt(film.secondAt(900))).toBeCloseTo(900, 5);
  });

  it("finishes every visit by the end", () => {
    expect(visits.every((v) => endOf(v) <= CLOSES)).toBe(true);
  });
});

describe("the vans", () => {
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
