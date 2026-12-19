import type { Branch } from "@/lib/types";

/** Minutes since midnight: the clock shown on screen. */
export const OPENS = 8 * 60;
export const CLOSES = 18 * 60;
/** Minutes of the day per second of film, between two moments. */
const PACE = 28;
/** Seconds on the opening caption, before the clock starts. */
const OPENING = 3.5;
/** Seconds on the day's total, half of them on each version of the day. */
const CLOSING = 9;

export type Version = "happened" | "coldflow";
export type Point = [lon: number, lat: number];

export interface Caption {
  title: string;
  text: string;
}

/** A real visit the film slows down on. */
export interface Moment extends Record<Version, Caption> {
  visitId: string;
  branch: Branch;
  at: number;
  /** Seconds the clock stands still. */
  hold: number;
  /** Seconds before the film shows the same visit with coldflow.ai. */
  turnsAfter?: number;
}

export interface Film {
  length: number;
  minuteAt: (second: number) => number;
  secondAt: (minute: number) => number;
  /** The version the film shows by itself. A visitor's own choice wins. */
  versionAt: (second: number) => Version;
}

export function makeFilm(moments: Moment[]): Film {
  let second = OPENING;
  let minute = OPENS;
  const stops = moments.map((m) => {
    second += (m.at - minute) / PACE;
    minute = m.at;
    const from = second;
    second += m.hold;
    return { from, to: second, moment: m };
  });
  const end = second + (CLOSES - minute) / PACE;

  return {
    length: end + CLOSING,
    minuteAt(s) {
      const held = stops.find((stop) => s >= stop.from && s <= stop.to);
      if (held) return held.moment.at;
      let clock = OPENS + Math.max(s - OPENING, 0) * PACE;
      for (const stop of stops) clock -= Math.min(Math.max(s - stop.from, 0), stop.to - stop.from) * PACE;
      return Math.min(clock, CLOSES);
    },
    secondAt(m) {
      if (m <= OPENS) return 0;
      const onMoment = stops.find((stop) => stop.moment.at === m);
      if (onMoment) return onMoment.from;
      const held = stops.filter((stop) => stop.moment.at < m).reduce((sum, stop) => sum + stop.moment.hold, 0);
      return OPENING + (m - OPENS) / PACE + held;
    },
    versionAt(s) {
      if (s >= end + CLOSING / 2) return "coldflow";
      return stops.some(({ from, to, moment }) => moment.turnsAfter !== undefined && s >= from + moment.turnsAfter && s < to) ? "coldflow" : "happened";
    },
  };
}

/** The caption on screen: the last moment reached. Null before the first one. */
export const momentAt = (moments: Moment[], minute: number) => moments.findLast((m) => m.at <= minute) ?? null;

export const clockText = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(Math.floor(minute % 60)).padStart(2, "0")}`;

/** When a visit counts as finished. A few installations run past the end of the film. */
export const endOf = (visit: { start: number; durationMin: number }) => Math.min(visit.start + visit.durationMin, CLOSES);

// ---------- Vans ----------

export type Roads = Record<string, { minutes: number; path: Point[] }>;

interface Leg {
  visitId: string;
  leaves: number;
  arrives: number;
  path: Point[];
  /** Distance travelled at each point of the path, in degrees corrected for latitude. */
  travelled: number[];
}

export interface Van {
  id: string;
  branch: Branch;
  legs: Leg[];
}

export interface VanPosition {
  at: Point;
  /** Degrees clockwise from north. */
  heading: number;
  moving: boolean;
  visitId: string;
  /** True until the van leaves its branch in the morning. */
  parked: boolean;
}

const eastScale = (lat: number) => Math.cos((lat * Math.PI) / 180);

/** One van per technician. Several recorded visits overlap: the van then drives on as soon as it can. */
export function makeVans(visits: { id: string; branch: Branch; van: string | null; start: number; durationMin: number }[], roads: Roads): Van[] {
  const byVan = Map.groupBy(visits.filter((v) => v.van !== null && roads[v.id]), (v) => v.van as string);
  return [...byVan].map(([id, stops]) => {
    const ordered = stops.toSorted((a, b) => a.start - b.start || a.id.localeCompare(b.id));
    const legs: Leg[] = [];
    ordered.forEach((visit, i) => {
      const road = roads[visit.id]!;
      const previous = legs.at(-1);
      const before = ordered[i - 1];
      const travel = Math.min(Math.max(road.minutes, 8), 60);
      const free = previous && before ? previous.arrives + 6 : OPENS - 60;
      const arrives = Math.max(visit.start, free + 8);
      const leaves = Math.max(free, arrives - travel);
      let distance = 0;
      const travelled = road.path.map((p, n) => {
        const last = road.path[n - 1];
        if (last) distance += Math.hypot((p[0] - last[0]) * eastScale(p[1]), p[1] - last[1]);
        return distance;
      });
      legs.push({ visitId: visit.id, leaves, arrives, path: road.path, travelled });
    });
    return { id, branch: ordered[0]!.branch, legs };
  });
}

export function vanAt(van: Van, minute: number): VanPosition {
  const index = Math.max(van.legs.findLastIndex((l) => l.leaves <= minute), 0);
  const leg = van.legs[index]!;
  const progress = Math.min(Math.max((minute - leg.leaves) / (leg.arrives - leg.leaves), 0), 1);
  const eased = progress * progress * (3 - 2 * progress);
  const goal = eased * (leg.travelled.at(-1) ?? 0);
  const next = Math.max(leg.travelled.findIndex((d) => d >= goal && d > 0), 1);
  const a = leg.path[next - 1] ?? leg.path[0]!;
  const b = leg.path[next] ?? a;
  const from = leg.travelled[next - 1] ?? 0;
  const span = (leg.travelled[next] ?? from) - from;
  const share = span > 0 ? (goal - from) / span : 0;
  return {
    at: [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share],
    heading: (Math.atan2((b[0] - a[0]) * eastScale(a[1]), b[1] - a[1]) * 180) / Math.PI,
    moving: progress > 0 && progress < 1,
    visitId: leg.visitId,
    parked: index === 0 && progress === 0,
  };
}
