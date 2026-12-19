import type { Point, SceneFrame, SceneStop, Tone } from "@/components/scene/IsoScene";
import { clockAt, DAY_RUNS, DRIVE, momentAt, PHONE, smooth } from "@/lib/replay/film";
import type { ReplayVisit } from "@/lib/replay/day";
import type { FilmFacts } from "@/lib/replay/story";
import { endOf, makeVans, vanAt, type Roads } from "@/lib/replay/timeline";
import type { Branch } from "@/lib/types";

/** Within "what happened": the paper slip, then Brévane's invoice, and the stop turns lost. */
export const SLIP = 3.6;
export const TURNS_LOST = 4.2;
/** Within "with coldflow.ai": the invoice's lines appear one by one after the phone, then its total. */
export const LINE_EVERY = 1.1;
export const totalAt = (lines: number) => PHONE + LINE_EVERY * lines;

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
  const of = (branch: Branch) => visits.filter((v) => v.branch === branch);
  const at = (v: ReplayVisit): Point => [v.lon, v.lat];
  const placesOf = (list: ReplayVisit[]) =>
    Object.entries(Object.groupBy(list, (v) => v.city))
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
    depots: [depots.Lyon, depots.Paris],
    streets: Object.values(roads).map((r) => r.path),
    stops: visits.map((v): SceneStop => ({ id: v.id, at: at(v), tone: "plain" })),
    fit: { Lyon: [...of("Lyon").map(at), depots.Lyon], Paris: [...of("Paris").map(at), depots.Paris] },
    places: { Lyon: placesOf(of("Lyon")), Paris: placesOf(of("Paris")) },
    /** Lyon's lost repairs, from the depot outwards: the order they turn green in the last chapter. */
    wave: of("Lyon").filter((v) => v.lost > 0).sort((a, b) => far(a) - far(b)).map((v) => v.id),
  };
}

export type Day = ReturnType<typeof prepareDay>;

/** Where the film is: the clock, and which city the camera shows. */
export function placeAt(second: number, day: Day) {
  const moment = momentAt(second);
  const minute = clockAt(second, day.times);
  const city: Branch = moment.id === "day" && moment.local >= DAY_RUNS ? "Paris" : "Lyon";
  return { moment, minute, city };
}

/** The colour and mark of every stop at this second. Plain until the story reaches it. */
export function tonesAt(second: number, day: Day, opening: boolean): Record<string, Tone> {
  const { moment, minute } = placeAt(second, day);
  const tones: Record<string, Tone> = {};
  if (opening) return tones;
  const { id, local, share } = moment;
  const waveDone = id === "wave" ? Math.floor(share * (day.wave.length + 1)) : id === "end" ? day.wave.length : 0;
  const turned = new Set(day.wave.slice(0, waveDone));
  for (const v of day.visits) {
    if (v.id === day.focus.id) continue;
    if (v.branch === "Paris") {
      if ((id === "day" && local >= DAY_RUNS) || id === "wave" || id === "end") tones[v.id] = "kept";
      continue;
    }
    if (id !== "day" && id !== "wave" && id !== "end") continue;
    if (endOf(v) > minute) continue;
    tones[v.id] = v.lost > 0 && !turned.has(v.id) ? "lost" : "kept";
  }
  const focus: Record<string, Tone> = {
    leave: "plain",
    repair: local >= DRIVE ? "live" : "plain",
    happened: local >= TURNS_LOST ? "lost" : "live",
    coldflow: local >= totalAt(day.lineCount) ? "kept" : "lost",
    day: "lost",
    wave: turned.has(day.focus.id) ? "kept" : "lost",
    end: "kept",
  };
  tones[day.focus.id] = focus[id] ?? "plain";
  return tones;
}

/** What moves at this second: every van at its place, the followed route, the routes being driven. */
export function frameAt(second: number, day: Day, opening: boolean): SceneFrame {
  const { moment, minute } = placeAt(second, day);
  const telling = ["leave", "repair", "happened", "coldflow"].includes(moment.id) && !opening;
  const vans = day.vans.map((van) => {
    const p = vanAt(van, opening ? 0 : minute);
    const followed = telling && van === day.followed;
    return { id: van.id, at: p.at, heading: p.heading, parked: p.parked || opening, followed, label: followed ? van.id : undefined };
  });
  const routes: SceneFrame["routes"] = [];
  if (!opening && (moment.id === "leave" || moment.id === "day")) {
    for (const van of day.vans) {
      if (van === day.followed && moment.id === "leave") continue;
      const leg = van.legs.find((l) => l.leaves <= minute && l.arrives > minute);
      if (leg) routes.push({ id: `${van.id}:${leg.visitId}`, path: leg.path });
    }
  }
  if (telling) {
    const { leaves, arrives } = day.leg;
    routes.push({ id: "followed", path: day.leg.path, done: smooth((minute - leaves) / (arrives - leaves)), main: true });
  }
  return { vans, routes, stops: tonesAt(second, day, opening) };
}
