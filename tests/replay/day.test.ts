import { describe, expect, it } from "vitest";
import { dayTotals, engineInvoice, recordedVisits, replayVisits } from "@/lib/replay/day";

const visits = recordedVisits();
const same = (a: number, b: number) => Math.abs(a - b) < 0.02;
const engine = new Map(visits.map((v) => [v.id, engineInvoice(v).totalExclVat]));
const idsWhere = (test: (v: (typeof visits)[number], bill: number) => boolean) => visits.filter((v) => test(v, engine.get(v.id)!)).map((v) => v.id).sort();

describe("Monday 27 July 2026", () => {
  it("has the 106 visits and the €1,690 printed by scripts/build_replay.py", () => {
    const count = (branch: string) => visits.filter((v) => v.branch === branch).length;
    expect([visits.length, count("Paris"), count("Lyon")]).toEqual([106, 82, 24]);
    expect(new Set(visits.map((v) => v.van).filter(Boolean)).size).toBe(28);
    expect(dayTotals(replayVisits()).lost).toBe(1689.64);
  });

  it("lost nothing in Paris, where reports are made on a phone", () => {
    expect(idsWhere((v) => v.lost > 0)).toEqual(["LY26-3228", "LY26-3268", "LY26-3437", "LY26-3523", "LY26-3564"]);
  });

  it("gets the script's amount from the engine, except where nobody named the machine of a contract customer", () => {
    // The script leaves those two out, the engine bills the part as Brévane did.
    expect(idsWhere((v, bill) => !same(bill, v.owed))).toEqual(["INT-IDF-2026-10098", "LY26-3489"]);
    for (const id of ["INT-IDF-2026-10098", "LY26-3489"]) expect(engine.get(id)).toBe(visits.find((v) => v.id === id)!.invoiced);
  });

  it("bills the compressor", () => {
    expect(engine.get("LY26-3228")).toBe(804.11);
  });

  it("explains every euro between Brévane's total and ours", () => {
    const { invoiced, engine: ours, lost, overcharged, unsure } = dayTotals(replayVisits());
    expect(invoiced + lost + unsure - overcharged).toBeCloseTo(ours, 2);
    // LY26-3519: its invoice is only matched by customer, date and amount, so the script does not count the missing fan.
    expect(idsWhere((v, bill) => bill - (v.invoiced ?? 0) - v.lost > 0.02)).toEqual(["LY26-3519"]);
    // An absent customer on a return visit, and labour a contract includes.
    expect(idsWhere((v, bill) => (v.invoiced ?? 0) - bill > 0.02)).toEqual(["INT-IDF-2026-10662", "LY26-3135"]);
  });
});
