import { describe, expect, it } from "vitest";
import { allStops, getStop } from "@/lib/data";
import { findGroups } from "@/lib/planning/grouping";
import { suggestGroups, planningContext } from "@/lib/planning/group";
import { applyEvents, MAX_PER_DAY, requiredSkill } from "@/lib/planning/plan";
import { releasableReturns } from "@/lib/planning/stock";
import type { EventContent, LiveEvent, Stop } from "@/lib/types";

const stops = allStops();
const context = planningContext(stops);
const event = (content: EventContent): LiveEvent => ({ id: crypto.randomUUID(), at: "2026-12-01T09:30:00Z", author: "test", ...content }) as LiveEvent;

describe("parts already in the company", () => {
  it("finds 24 of the 43 waiting visits, after keeping stock for scheduled returns (scripts/hidden_findings.py)", () => {
    const found = releasableReturns(stops, context);
    expect(stops.filter((s) => s.status === "waiting_for_part")).toHaveLength(43);
    expect(found).toHaveLength(24);
    expect(found.filter((r) => r.stop.priority === "P1")).toHaveLength(9);
    expect(found.filter((r) => !r.van && r.from === r.stop.branch)).toHaveLength(14);
    expect(found.filter((r) => !r.van && r.from !== r.stop.branch)).toHaveLength(3);
    expect(found.filter((r) => r.van)).toHaveLength(7);
  });

  it("takes from a colleague's van only what it holds above its kit, in the same branch", () => {
    for (const r of releasableReturns(stops, context).filter((r) => r.van)) {
      expect(r.van).not.toBe(r.stop.technicianId);
      expect(context.technicians[r.van!]?.branch).toBe(r.stop.branch);
      expect(r.unitsLeft).toBeGreaterThanOrEqual(0);
      expect(r.unitsLeft).toBeLessThan(context.vanSpare[r.part]![r.van!]!);
    }
  });

  it("never promises the same unit twice", () => {
    const used = new Map<string, number>();
    for (const r of releasableReturns(stops, context).filter((r) => !r.van)) used.set(`${r.part}|${r.from}`, (used.get(`${r.part}|${r.from}`) ?? 0) + 1);
    const reserved = stops.filter((s) => s.type === "return" && s.status === "scheduled" && s.expectedPart).length;
    expect(reserved).toBeGreaterThan(0);
    for (const [key, count] of used) {
      const [ref, branch] = key.split("|") as [string, "Paris" | "Lyon"];
      expect(count).toBeLessThanOrEqual(context.warehouse[ref]![branch]);
    }
  });

  it("scheduling a return keeps its unit for it and releases nothing else", () => {
    const first = releasableReturns(stops, context)[0]!;
    const after = applyEvents(stops, [event({ kind: "return_scheduled", stopId: first.stop.id })]);
    expect(after.find((s) => s.id === first.stop.id)?.status).toBe("scheduled");
    expect(releasableReturns(after, context).map((r) => r.stop.id)).not.toContain(first.stop.id);
    expect(releasableReturns(after, context).length).toBeLessThanOrEqual(23);
  });
});

describe("groups of visits", () => {
  const groups = suggestGroups(stops);
  const ofStop = (id: string) => getStop(id)!;

  it("finds some, each avoiding at least one trip and explained in one sentence", () => {
    expect(groups.length).toBeGreaterThan(5);
    for (const g of groups) {
      expect(g.tripsAvoided).toBeGreaterThanOrEqual(1);
      expect(g.reason.endsWith(".")).toBe(true);
      expect(g.reason, "one sentence").not.toMatch(/\.\s+[A-Z]/);
      expect(g.stopIds.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("uses a visit in at most one group", () => {
    const ids = groups.flatMap((g) => g.stopIds);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("breaks no constraint, on every day of the week", () => {
    const after = applyEvents(stops, groups.map((g) => event({ kind: "stops_grouped", stopIds: g.stopIds, date: g.date, technicianId: g.technicianId })));
    const byId = new Map(after.map((s) => [s.id, s]));
    for (const g of groups) {
      for (const move of g.moves) {
        const before = ofStop(move.stopId);
        const now = byId.get(move.stopId)!;
        expect(before.status, "only scheduled visits move").toBe("scheduled");
        expect(now.date).toBe(g.date);
        expect(now.technicianId).toBe(g.technicianId);
        expect(now.slot).toBe(move.toSlot);
        if (before.priority === "P1") {
          expect(now.date >= before.date ? now.date === before.date : true, "an urgent visit is never delayed").toBe(true);
          if (now.date === before.date) expect(["08:00-10:00", "10:00-12:00", "13:30-15:30", "15:30-17:30"].indexOf(now.slot)).toBeLessThanOrEqual(["08:00-10:00", "10:00-12:00", "13:30-15:30", "15:30-17:30"].indexOf(before.slot));
        }
        expect(context.technicians[now.technicianId]!.skill, "right skill").toBe(requiredSkill(context.machines[now.machineId]!.type));
        expect(context.technicians[now.technicianId]!.branch).toBe(now.branch);
      }
    }
    const perDay = Map.groupBy(after, (s) => `${s.technicianId}|${s.date}`);
    for (const [key, day] of perDay) {
      const before = stops.filter((s) => `${s.technicianId}|${s.date}` === key).length;
      expect(day.length, `load of ${key}`).toBeLessThanOrEqual(Math.max(MAX_PER_DAY, before));
    }
    // The export already double-books a few slots; a visit we move never adds to that.
    for (const g of groups) {
      for (const move of g.moves) {
        const sharing = after.filter((s) => s.technicianId === g.technicianId && s.date === g.date && s.slot === move.toSlot);
        expect(sharing.map((s) => s.id), `slot of ${move.stopId}`).toEqual([move.stopId]);
      }
    }
  });

  it("covers several days of the week", () => {
    expect(new Set(groups.map((g) => g.date)).size).toBeGreaterThanOrEqual(3);
  });

  it("is quiet once accepted: the same visits are not suggested again", () => {
    const accepted = groups[0]!;
    const after = applyEvents(stops, [event({ kind: "stops_grouped", stopIds: accepted.stopIds, date: accepted.date, technicianId: accepted.technicianId })]);
    const again = findGroups(after, context);
    const moved = new Set(accepted.moves.map((m) => m.stopId));
    expect(again.flatMap((g) => g.moves.map((m) => m.stopId)).filter((id) => moved.has(id) && again.some((g) => g.date !== accepted.date))).toEqual([]);
    expect(again.length).toBeLessThan(groups.length);
  });

  it("never moves a visit waiting for a part or in progress", () => {
    const moved = groups.flatMap((g) => g.moves.map((m) => ofStop(m.stopId)));
    expect(moved.every((s: Stop) => s.status === "scheduled")).toBe(true);
  });
});
