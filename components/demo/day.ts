import type { Point, SceneFrame, SceneStop, Tone } from "@/components/scene/IsoScene";
import { APPROVED, clockAt, momentAt, smooth, STEP, WAVE_FROM, WAVE_LASTS } from "@/lib/replay/film";
import type { ReplayVisit } from "@/lib/replay/day";
import type { FilmFacts } from "@/lib/replay/story";
import { endOf, makeVans, vanAt, type Roads } from "@/lib/replay/timeline";
import type { Branch } from "@/lib/types";

/** Within "the code prices it": Brévane's invoice first, then ours, one line every `LINE_EVERY` seconds, then its total. */
export const LINE_EVERY = 0.8;
export const totalAt = (lines: number) => STEP + LINE_EVERY * lines;

/** The day, ready for the scene: vans, depots, the followed repair and the order of the final wave. */
export function prepareDay(visits: ReplayVisit[], roads: Roads, facts: FilmFacts) {
  const vans = makeVans(visits, roads);
  const followed = vans.find((v) => v.id === facts.focus.van);
  const leg = followed?.legs.find((l) => l.visitId === facts.focus.id);
  const focus = visits.find((v) => v.id === facts.focus.id);
  if (!followed || !leg || !focus) throw new Error("The film needs the followed van's leg");
  const times = { leaves: leg.leaves, arrives: leg.arrives, ends: endOf(focus) };
  const depotOf = (branch: Branch): Point => vans.find((v) => v.branch === branch)!.legs[0]!.path[0]!;
  const depots = { Lyon: depotOf("Lyon"), Paris: depotOf("Paris") };
  const lyon = visits.filter((v) => v.branch === "Lyon");
  const at = (v: ReplayVisit): Point => [v.lon, v.lat];
  const places = Object.entries(Object.groupBy(lyon, (v) => v.city))
    .sort((a, b) => b[1]!.length - a[1]!.length)
    .slice(0, 6)
    .map(([name, here]) => ({ name, at: [here!.reduce((s, v) => s + v.lon, 0) / here!.length, here!.reduce((s, v) => s + v.lat, 0) / here!.length] as Point }));
  const far = (v: ReplayVisit) => Math.hypot(v.lon - depots.Lyon[0], v.lat - depots.Lyon[1]);
  return {
    visits,
    vans,
    followed,
    leg,
    focus,
    times,
    /** Lines on our engine's invoice: the total appears after the last one. */
    lineCount: facts.focus.lines.length,
    depot: depots.Lyon,
    depots: [depots.Lyon, depots.Paris],
    streets: Object.values(roads).map((r) => r.path),
    stops: visits.map((v): SceneStop => ({ id: v.id, at: at(v), tone: "plain" })),
    fit: [...lyon.map(at), depots.Lyon],
    places,
    /** Lyon's other lost repairs, from the depot outwards: the order they turn billed in the last beat. */
    wave: lyon.filter((v) => v.lost > 0 && v.id !== facts.focus.id).sort((a, b) => far(a) - far(b)).map((v) => v.id),
  };
}

export type Day = ReturnType<typeof prepareDay>;

/** How many of the day's other lost repairs have turned billed at this second. */
export function waveDoneAt(second: number, day: Day): number {
  const { id, local } = momentAt(second);
  if (id === "end") return day.wave.length;
  if (id !== "monday") return 0;
  return Math.min(Math.max(Math.ceil(((local - WAVE_FROM) / WAVE_LASTS) * day.wave.length), 0), day.wave.length);
}

/** The colour of every stop at this second. Plain until the story reaches it. */
export function tonesAt(second: number, day: Day): Record<string, Tone> {
  const moment = momentAt(second);
  const minute = clockAt(second, day.times);
  const { id, local } = moment;
  const tones: Record<string, Tone> = {};
  if (id === "monday" || id === "end") {
    const turned = new Set(day.wave.slice(0, waveDoneAt(second, day)));
    for (const v of day.visits) {
      if (v.branch === "Paris") tones[v.id] = "kept";
      else if (endOf(v) <= minute) tones[v.id] = v.lost > 0 && !turned.has(v.id) ? "lost" : "kept";
    }
  }
  // The followed repair: a breakdown, waiting, being repaired, billed without its part, waiting for a yes, billed in full.
  const focus: Record<string, Tone> = {
    call: "lost",
    part: "wait",
    repair: "live",
    price: local < STEP ? "lost" : "wait",
    approve: local < APPROVED ? "wait" : "kept",
    monday: "kept",
    end: "kept",
  };
  tones[day.focus.id] = focus[id] ?? "plain";
  return tones;
}

/** What moves at this second: every van at its place, the followed route, the routes being driven. */
export function frameAt(second: number, day: Day): SceneFrame {
  const { id } = momentAt(second);
  const minute = clockAt(second, day.times);
  const waiting = id === "call" || id === "part";
  const telling = id === "part" || id === "repair" || id === "price" || id === "approve";
  const vans = day.vans.map((van) => {
    const p = vanAt(van, waiting ? 0 : minute);
    const followed = telling && van === day.followed;
    return { id: van.id, at: p.at, heading: p.heading, parked: p.parked || waiting, followed, label: followed ? van.id : undefined };
  });
  const routes: SceneFrame["routes"] = [];
  if (id === "monday") {
    for (const van of day.vans) {
      const leg = van.legs.find((l) => l.leaves <= minute && l.arrives > minute);
      if (leg) routes.push({ id: `${van.id}:${leg.visitId}`, path: leg.path });
    }
  }
  if (telling) {
    const { leaves, arrives } = day.leg;
    routes.push({ id: "followed", path: day.leg.path, done: id === "part" ? 0 : smooth((minute - leaves) / (arrives - leaves)), main: true });
  }
  return { vans, routes, stops: tonesAt(second, day) };
}
