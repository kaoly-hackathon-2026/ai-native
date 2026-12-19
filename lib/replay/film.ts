import { CLOSES, endOf, OPENS } from "./timeline";

/** The film's chapters, in seconds. Chapter 0 is the opening: nothing moves until play is pressed. */
export const CHAPTERS = [
  { id: "leave", seconds: 5, name: "The vans leave" },
  { id: "repair", seconds: 10, name: "The repair" },
  { id: "happened", seconds: 9, name: "What happened" },
  { id: "coldflow", seconds: 11, name: "With coldflow.ai" },
  { id: "day", seconds: 9, name: "The whole day" },
  { id: "wave", seconds: 4, name: "Every repair billed" },
] as const;

export type ChapterId = (typeof CHAPTERS)[number]["id"];

export const STARTS = CHAPTERS.reduce<number[]>((starts, c, i) => [...starts, (starts[i - 1] ?? 0) + (CHAPTERS[i - 1]?.seconds ?? 0)], []);
export const FILM_LENGTH = CHAPTERS.reduce((sum, c) => sum + c.seconds, 0);

export interface Moment {
  index: number;
  id: ChapterId | "end";
  /** Seconds since the chapter started. */
  local: number;
  /** From 0 to 1 through the chapter. */
  share: number;
}

export function momentAt(second: number): Moment {
  if (second >= FILM_LENGTH) return { index: CHAPTERS.length, id: "end", local: 0, share: 1 };
  const index = Math.max(STARTS.findLastIndex((start) => start <= second), 0);
  const chapter = CHAPTERS[index]!;
  const local = second - STARTS[index]!;
  return { index, id: chapter.id, local, share: Math.min(local / chapter.seconds, 1) };
}

/** Within the repair chapter, the van drives for this many seconds, then works on the machine. */
export const DRIVE = 6;
/** Within the whole day, the clock runs for this many seconds, then the camera glides to Paris. */
export const DAY_RUNS = 6;
/** Within the coldflow.ai chapter: the phone first, then the invoice building line by line. */
export const PHONE = 4;

const between = (from: number, to: number, share: number) => from + (to - from) * Math.min(Math.max(share, 0), 1);

/** The clock on screen, in minutes since midnight. The followed van leaves at `leaves`, arrives at `arrives`, and the repair ends at `ends`. */
export function clockAt(second: number, { leaves, arrives, ends }: { leaves: number; arrives: number; ends: number }): number {
  const { id, local } = momentAt(second);
  switch (id) {
    case "leave":
      return between(OPENS, leaves, local / CHAPTERS[0].seconds);
    case "repair":
      return local < DRIVE ? between(leaves, arrives, local / DRIVE) : between(arrives, ends, (local - DRIVE) / (CHAPTERS[1].seconds - DRIVE));
    case "happened":
    case "coldflow":
      return ends;
    case "day":
      return between(ends, CLOSES, local / DAY_RUNS);
    default:
      return CLOSES;
  }
}

/** Smooth in and out, as the van drives: the route's driven part must stop right under it. */
export const smooth = (share: number) => {
  const t = Math.min(Math.max(share, 0), 1);
  return t * t * (3 - 2 * t);
};

/** What the day has lost when the clock shows this minute: the visits finished by then. */
export const lostBy = (visits: { lost: number; start: number; durationMin: number }[], minute: number) =>
  visits.filter((v) => endOf(v) <= minute).reduce((sum, v) => sum + v.lost, 0);
