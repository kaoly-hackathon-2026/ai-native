import { byPriority, WAREHOUSE, type PlanningContext } from "./plan";
import type { Branch, Stop } from "@/lib/types";

export interface ReleasableReturn {
  stop: Stop;
  part: string;
  /** Where the unit comes from: the visit's own branch, or the other one. */
  from: Branch;
  /** Units left there after the ones kept for other visits. */
  unitsLeft: number;
  /** The colleague whose van gives its spare unit, when no warehouse has one; null for a warehouse. */
  van: string | null;
}

const other = (branch: Branch): Branch => (branch === "Paris" ? "Lyon" : "Paris");

/**
 * Visits waiting for a part that the company already holds.
 * Three places, in this order: the visit's branch warehouse, the other branch's, then another technician's van of the same branch.
 * A van only gives what it holds above its kit target, so no kit is broken; the van with the most spare goes first.
 * Stock first goes to returns already scheduled, then to the visits waiting, most urgent first, each unit used once.
 * The same rule as scripts/hidden_findings.py, which finds 24 of 43 on 1 December.
 */
export function releasableReturns(stops: readonly Stop[], context: PlanningContext): ReleasableReturn[] {
  const left = new Map(Object.entries(context.warehouse).map(([ref, units]) => [ref, { ...units }]));
  const spare = new Map(Object.entries(context.vanSpare).map(([ref, vans]) => [ref, { ...vans }]));
  const take = (stop: Stop, ref: string): Omit<ReleasableReturn, "stop" | "part"> | null => {
    const units = left.get(ref);
    for (const from of [stop.branch, other(stop.branch)]) {
      if (units && units[from] > 0) {
        units[from] -= 1;
        return { from, unitsLeft: units[from], van: null };
      }
    }
    const vans = spare.get(ref) ?? {};
    const giver = Object.entries(vans)
      .filter(([id, n]) => n > 0 && id !== stop.technicianId && context.technicians[id]?.branch === stop.branch)
      .sort(([a, n], [b, m]) => m - n || a.localeCompare(b))[0];
    if (!giver) return null;
    vans[giver[0]] = giver[1] - 1;
    return { from: stop.branch, unitsLeft: giver[1] - 1, van: giver[0] };
  };

  for (const stop of stops) if (stop.type === "return" && stop.status === "scheduled" && stop.expectedPart) take(stop, stop.expectedPart);

  const found: ReleasableReturn[] = [];
  for (const stop of stops.filter((s) => s.status === "waiting_for_part" && s.expectedPart).sort(byPriority)) {
    const part = stop.expectedPart!;
    const taken = take(stop, part);
    if (taken) found.push({ stop, part, ...taken });
  }
  return found;
}

export const warehouseOf = (branch: Branch) => WAREHOUSE[branch];
