import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import roads from "@/app-data/replay-routes.json";
import { prepareDay, tonesAt, totalAt } from "@/components/demo/day";
import { linesOf } from "@/components/demo/script";
import { euros } from "@/lib/format";
import { dayTotals, replayVisits } from "@/lib/replay/day";
import { APPROVED, BEATS, clockAt, FILM_LENGTH, LENGTHS, momentAt, STARTS, STEP } from "@/lib/replay/film";
import { CALL, filmFacts, FOCUS } from "@/lib/replay/story";
import { CLOSES, type Roads } from "@/lib/replay/timeline";

const visits = replayVisits();
const facts = filmFacts(visits);
const day = prepareDay(visits, roads as unknown as Roads, facts);
const lines = linesOf(facts);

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

describe("the call", () => {
  it("is the request of the same job in Lyon's export, word for word", () => {
    const [head, ...rows] = readFileSync(join(process.cwd(), "data", "interventions", "interventions_lyon.csv"), "utf8").replace(/^\uFEFF/, "").split(/\r?\n/);
    const names = head!.split(";");
    const row = rows.map((r) => r.split(";")).find((r) => r[0] === FOCUS)!;
    const cell = (name: string) => row[names.indexOf(name)];
    const [date, time] = cell("Date demande")!.split(" ");
    expect(date!.split("/").reverse().join("-")).toBe(CALL.openedOn);
    expect(time).toBe(CALL.at);
    expect(cell("Panne signalée")).toBe(CALL.words);
    expect(cell("Matériel")).toBe(CALL.machineWords);
    expect(cell("Type")).toBe("RETOUR");
    expect([facts.call.waitDays, facts.returnVisit, facts.part.name]).toEqual([14, true, "Compressor Kalda 114"]);
  });
});

describe("the film", () => {
  it("lasts 75 seconds at most, in six beats of 8 to 12 seconds, and its clock never goes back", () => {
    expect(FILM_LENGTH).toBeLessThanOrEqual(75);
    expect(BEATS.map((b) => b.id)).toEqual(["call", "part", "repair", "price", "approve", "monday"]);
    for (const seconds of LENGTHS) expect(seconds >= 8 && seconds <= 12).toBe(true);
    let last = 0;
    for (let s = 0; s <= FILM_LENGTH; s += 0.05) {
      const minute = clockAt(s, day.times);
      expect(minute).toBeGreaterThanOrEqual(last - 1e-6);
      last = minute;
    }
    expect([clockAt(0, day.times), clockAt(FILM_LENGTH, day.times)]).toEqual([day.times.leaves, CLOSES]);
  });

  it("says one line every three seconds, each done by a model, code or a person, and never holds one longer", () => {
    expect(STEP).toBeLessThanOrEqual(3);
    for (const beat of BEATS) {
      expect(lines[beat.id]).toHaveLength(beat.steps);
      for (const line of lines[beat.id]) expect(["AI", "Code", "A person"]).toContain(line.kind);
    }
    // Only listening and reading are a model.
    expect(BEATS.flatMap((b) => lines[b.id]).filter((l) => l.kind === "AI").map((l) => l.who)).toEqual(["Phone assistant", "Report reader"]);
    expect(momentAt(STARTS[2]! + STEP * 3 + 0.1).step).toBe(3);
  });

  it("shows the repair lost on Brévane's invoice, waiting for a yes, then billed, then every Lyon repair billed by the end", () => {
    const tone = (s: number) => tonesAt(s, day)[FOCUS];
    expect(tone(STARTS[3]! + 1)).toBe("lost");
    expect(tone(STARTS[3]! + totalAt(day.lineCount) + 0.1)).toBe("wait");
    expect(tone(STARTS[4]! + APPROVED - 0.1)).toBe("wait");
    expect(tone(STARTS[4]! + APPROVED + 0.1)).toBe("kept");
    const lyon = visits.filter((v) => v.branch === "Lyon");
    const counted = tonesAt(STARTS[5]! + STEP - 0.01, day);
    expect(lyon.filter((v) => counted[v.id] === "lost").map((v) => v.id).sort()).toEqual([...day.wave].sort());
    expect(day.wave).toHaveLength(facts.lyon.lostVisits - 1);
    const end = tonesAt(FILM_LENGTH, day);
    expect(lyon.every((v) => end[v.id] === "kept")).toBe(true);
    expect(momentAt(FILM_LENGTH).id).toBe("end");
  });

  it("writes every amount of the log from the facts", () => {
    const text = BEATS.flatMap((b) => lines[b.id]).map((l) => [l.text, l.before, l.after].join(" ")).join(" ");
    for (const amount of [euros(facts.focus.invoiced), euros(facts.focus.engine), "€718", "€1,690", "€185,000"]) expect(text).toContain(amount);
  });
});
