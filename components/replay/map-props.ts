import type { ReplayVisit } from "@/lib/replay/day";
import { endOf, type Van, type Version } from "@/lib/replay/timeline";
import type { ReplayClock } from "./clock";

export interface ReplayMapProps {
  visits: ReplayVisit[];
  vans: Van[];
  clock: ReplayClock;
  version: Version;
  /** The visit the film is slowing down on. */
  focus: ReplayVisit | null;
  onPick: (visitId: string) => void;
}

export type StopLook = "waiting" | "done" | "lost" | "kept";

/** Work never billed turns red in what happened, and blue with coldflow.ai. */
export function stopLook(visit: ReplayVisit, minute: number, version: Version): StopLook {
  if (endOf(visit) > minute) return "waiting";
  if (visit.lost === 0) return "done";
  return version === "happened" ? "lost" : "kept";
}

/** The closest point under a finger or a pointer, within reach. */
export function closest<T extends { x: number; y: number }>(points: T[], x: number, y: number, reach: number): T | null {
  let best: T | null = null;
  let distance = reach;
  for (const point of points) {
    const d = Math.hypot(point.x - x, point.y - y);
    if (d < distance) [best, distance] = [point, d];
  }
  return best;
}
