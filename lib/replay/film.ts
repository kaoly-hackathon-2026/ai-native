import { CLOSES } from "./timeline";

/** Every line of the log holds this long: about half a second to appear, then at most 2.5 seconds to read. */
export const STEP = 3;

/** One breakdown, from the call to the cash, in six beats. Each step adds one line to the log. */
export const BEATS = [
  { id: "call", steps: 3, name: "The customer calls" },
  { id: "part", steps: 3, name: "The part is loaded" },
  { id: "repair", steps: 4, name: "The technician repairs" },
  { id: "price", steps: 3, name: "The code prices it" },
  { id: "approve", steps: 3, name: "The office approves" },
  { id: "monday", steps: 3, name: "Marion’s Monday" },
] as const;

export type BeatId = (typeof BEATS)[number]["id"];

export const LENGTHS = BEATS.map((b) => b.steps * STEP);
export const STARTS = LENGTHS.reduce<number[]>((starts, _, i) => [...starts, (starts[i - 1] ?? 0) + (LENGTHS[i - 1] ?? 0)], []);
export const FILM_LENGTH = LENGTHS.reduce((sum, seconds) => sum + seconds, 0);

export interface Moment {
  index: number;
  id: BeatId | "end";
  /** Seconds since the beat started. */
  local: number;
  /** From 0 to 1 through the beat. */
  share: number;
  /** The line of the log being said, from 0. */
  step: number;
}

export function momentAt(second: number): Moment {
  if (second >= FILM_LENGTH) return { index: BEATS.length, id: "end", local: 0, share: 1, step: 0 };
  const index = Math.max(STARTS.findLastIndex((start) => start <= second), 0);
  const beat = BEATS[index]!;
  const local = second - STARTS[index]!;
  return { index, id: beat.id, local, share: Math.min(local / LENGTHS[index]!, 1), step: Math.min(Math.floor(local / STEP), beat.steps - 1) };
}

/** Within the repair, the van drives for the first two lines, then the technician works. */
export const DRIVE = 2 * STEP;
/** Within the approval, the office clicks a little after its line appears. */
export const APPROVED = STEP + 1.2;
/** Within Marion's Monday, the other lost repairs of the day turn billed one by one, from the second line. */
export const WAVE_FROM = STEP;
export const WAVE_LASTS = 1.4 * STEP;

const between = (from: number, to: number, share: number) => from + (to - from) * Math.min(Math.max(share, 0), 1);

/** The scene's clock, in minutes since midnight. The followed van leaves at `leaves`, arrives at `arrives`, and the repair ends at `ends`. */
export function clockAt(second: number, { leaves, arrives, ends }: { leaves: number; arrives: number; ends: number }): number {
  const { id, local, index } = momentAt(second);
  switch (id) {
    case "call":
    case "part":
      return leaves;
    case "repair":
      return local < DRIVE ? between(leaves, arrives, local / DRIVE) : between(arrives, ends, (local - DRIVE) / (LENGTHS[index]! - DRIVE));
    case "price":
    case "approve":
      return ends;
    case "monday":
      return between(ends, CLOSES, local / STEP);
    default:
      return CLOSES;
  }
}

/** Smooth in and out, as the van drives: the route's driven part must stop right under it. */
export const smooth = (share: number) => {
  const t = Math.min(Math.max(share, 0), 1);
  return t * t * (3 - 2 * t);
};
