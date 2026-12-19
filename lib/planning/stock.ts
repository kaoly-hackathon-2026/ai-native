import { byPriority, WAREHOUSE, type PlanningContext } from "./plan";
import type { Branch, Stop } from "@/lib/types";

export interface ReleasableReturn {
  stop: Stop;
  part: string;
  /** Where the unit comes from: the visit's own branch, or the other one. */
  from: Branch;
  /** Units left there after the ones kept for other visits. */
  unitsLeft: number;
}

const other = (branch: Branch): Branch => (branch === "Paris" ? "Lyon" : "Paris");

/**
 * Visits waiting for a part that the warehouse already holds.
 * Stock first goes to returns already scheduled, then to the visits waiting, most urgent first, each unit used once.
 * The same rule as scripts/hidden_findings.py, which finds 17 of 43 on 1 December.
 */
export function releasableReturns(stops: readonly Stop[], context: PlanningContext): ReleasableReturn[] {
  const left = new Map(Object.entries(context.warehouse).map(([ref, units]) => [ref, { ...units }]));
  const take = (stop: Stop, ref: string): { from: Branch; unitsLeft: number } | null => {
    const units = left.get(ref);
    if (!units) return null;
    for (const from of [stop.branch, other(stop.branch)]) {
      if (units[from] > 0) {
        units[from] -= 1;
        return { from, unitsLeft: units[from] };
      }
    }
    return null;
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
