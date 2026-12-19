/**
 * The isometric model's geometry, shared by the live scene (three.js) and the still picture (SVG),
 * so that both draw exactly the same image. No browser and no three.js here.
 */

export type Point = [lon: number, lat: number];
/** The meaning colours of the product. A stop's tone is said by a colour and by a mark. */
export type Tone = "plain" | "live" | "kept" | "lost" | "wait";

export interface SceneStop {
  id: string;
  at: Point;
  tone: Tone;
  /** The customer in focus: a small building rises from its puck. */
  lifted?: boolean;
}

export interface SceneVan {
  id: string;
  at: Point;
  /** Degrees clockwise from north. */
  heading: number;
  /** Shown in a bubble above the van, for the followed van only. */
  label?: string;
  followed?: boolean;
  /** Waiting at its depot: drawn in a row with the others. */
  parked?: boolean;
}

export interface SceneRoute {
  id: string;
  path: Point[];
  /** Share already driven, from 0 to 1. */
  done?: number;
  /** The followed van's route: thick, with chevrons sliding forward. */
  main?: boolean;
}

/** What moves: read on every drawn image, so nothing re-renders in React. */
export interface SceneFrame {
  stops?: Record<string, Tone>;
  vans: SceneVan[];
  routes: SceneRoute[];
}

/** `shift` moves the point of interest away from the middle, as a share of the window: [0, -0.1] puts it higher. */
export type SceneView =
  | { fit: Point[]; shift?: [number, number] }
  | { around: Point; closeness: number; shift?: [number, number] }
  | { follow: string; closeness: number; shift?: [number, number] };

export interface Place {
  name: string;
  at: Point;
}

// ---------- From the Earth to the table ----------

const EARTH_RADIUS = 6_378_137;
const RAD = Math.PI / 180;

/** Metres east and north of the scene's centre. */
export type Local = [east: number, north: number];

/** Web Mercator, scaled to true metres at the centre: shapes keep their angles, close numbers keep their precision. */
export function makeLocal(centre: Point) {
  const scale = EARTH_RADIUS * Math.cos(centre[1] * RAD);
  const northOf = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2));
  const north0 = northOf(centre[1]);
  return ([lon, lat]: Point): Local => [scale * (lon - centre[0]) * RAD, scale * (northOf(lat) - north0)];
}

/** The middle of what the scene shows: the first depot, or the middle of the stops. */
export function sceneCentre(depots: Point[], stops: { at: Point }[]): Point {
  if (depots[0]) return depots[0];
  if (stops.length === 0) return [2.35, 48.85];
  const lon = stops.reduce((s, { at }) => s + at[0], 0);
  const lat = stops.reduce((s, { at }) => s + at[1], 0);
  return [lon / stops.length, lat / stops.length];
}

// ---------- The camera ----------

/** True isometric: looking down at 35.26°, turned 45°, north to the upper right. */
export const ELEVATION = Math.asin(Math.tan(Math.PI / 6));
export const SIN = Math.sin(ELEVATION);
export const COS = Math.cos(ELEVATION);
const ROOT2 = Math.SQRT2;

/** A point of the table on the screen's plane, in metres: x to the right, y up. Height in metres above the ground. */
export const screenOf = (east: number, north: number, height = 0): [number, number] => [(east + north) / ROOT2, ((north - east) / ROOT2) * SIN + height * COS];

/** The point of the ground seen at this place of the screen's plane. */
export function groundOf(x: number, y: number): Local {
  const sum = x * ROOT2;
  const diff = (y * ROOT2) / SIN;
  return [(sum - diff) / 2, (sum + diff) / 2];
}

/** Where the camera looks and how close: `scale` is metres per CSS pixel. */
export interface Camera {
  east: number;
  north: number;
  scale: number;
}

/** Room left around what must be seen, in pixels. */
const MARGIN = 56;
/** Metres across the window's shorter side, far and close. */
const FAR_SPAN = 30_000;
const NEAR_SPAN = 700;

export function fitCamera(points: Local[], width: number, height: number, shift: [number, number] = [0, 0]): Camera {
  if (points.length === 0) return { east: 0, north: 0, scale: FAR_SPAN / Math.max(Math.min(width, height), 1) };
  let [left, right, bottom, top] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const [e, n] of points) {
    const [x, y] = screenOf(e, n);
    left = Math.min(left, x);
    right = Math.max(right, x);
    bottom = Math.min(bottom, y);
    top = Math.max(top, y);
  }
  const margin = Math.max(Math.min(MARGIN, Math.min(width, height) * 0.12), Math.min(width, height) * 0.1);
  const scale = Math.max((right - left) / Math.max(width - 2 * margin, 1), (top - bottom) / Math.max(height - 2 * margin, 1), 4);
  const [east, north] = groundOf((left + right) / 2 - shift[0] * width * scale, (top + bottom) / 2 + shift[1] * height * scale);
  return { east, north, scale };
}

export function aroundCamera(at: Local, closeness: number, width: number, height: number, shift: [number, number] = [0, 0]): Camera {
  const span = FAR_SPAN * (NEAR_SPAN / FAR_SPAN) ** Math.min(Math.max(closeness, 0), 1);
  const scale = span / Math.max(Math.min(width, height), 1);
  const [x, y] = screenOf(...at);
  const [east, north] = groundOf(x - shift[0] * width * scale, y + shift[1] * height * scale);
  return { east, north, scale };
}

/** A point of the table in CSS pixels, from the window's top left corner. */
export function pixelOf(camera: Camera, width: number, height: number, east: number, north: number, up = 0): [number, number] {
  const [x, y] = screenOf(east, north, up);
  const [cx, cy] = screenOf(camera.east, camera.north);
  return [width / 2 + (x - cx) / camera.scale, height / 2 - (y - cy) / camera.scale];
}

// ---------- Sizes on screen ----------

/** Sizes in CSS pixels at the wide view. Things grow a little as the camera comes closer, never shrink. */
export const SIZE = {
  street: 3,
  route: 16,
  otherRoute: 7,
  puck: 15,
  van: 38,
  depot: 64,
};

/** How much things grow at this closeness: 1 far away, up to 2 very close. Smaller on a phone. */
export function growth(scale: number, width: number, height: number) {
  const room = Math.min(width, height) < 520 ? 0.82 : 1;
  return room * Math.min(Math.max((26 / scale) ** 0.22, 1), 2);
}

/** Lyon's or Paris's road paths can cross: a route's length, along its points. */
export function lengths(path: Local[]): number[] {
  let total = 0;
  return path.map((p, i) => {
    const before = path[i - 1];
    if (before) total += Math.hypot(p[0] - before[0], p[1] - before[1]);
    return total;
  });
}

/** A path cut at a share of its length: the part driven, then the part ahead. */
export function splitPath(path: Local[], share: number): [Local[], Local[]] {
  const along = lengths(path);
  const total = along.at(-1) ?? 0;
  const goal = Math.min(Math.max(share, 0), 1) * total;
  const next = along.findIndex((d) => d >= goal);
  if (next <= 0) return share <= 0 ? [[], path] : [path, []];
  const a = path[next - 1]!;
  const b = path[next]!;
  const span = along[next]! - along[next - 1]!;
  const t = span > 0 ? (goal - along[next - 1]!) / span : 0;
  const cut: Local = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  return [[...path.slice(0, next), cut], [cut, ...path.slice(next)]];
}

/** Parked vans stand in rows in front of their depot, in metres from it, for a van of this length. */
export function parkingSpot(index: number, vanLength: number): Local {
  const perRow = 5;
  const column = index % perRow;
  const row = Math.floor(index / perRow);
  // In front of the depot is to the south-east, towards the viewer.
  const across = (column - (perRow - 1) / 2) * vanLength * 0.62;
  const back = vanLength * (1.35 + row * 1.2);
  return [across / Math.SQRT2 + back / Math.SQRT2, -back / Math.SQRT2 + across / Math.SQRT2];
}

/** The tone's word, for the still picture's screen readers and for tests. */
export const TONE_WORDS: Record<Tone, string> = { plain: "planned", live: "now", kept: "billed", lost: "not billed", wait: "waiting" };

/** Where each van stands on the table: on its road, or in its row at the nearest depot. */
export function placeVans(vans: SceneVan[], depots: Local[], local: (p: Point) => Local, vanLength: number): Map<string, Local> {
  const places = new Map<string, Local>();
  const parkedAt = new Map<number, number>();
  for (const van of vans) {
    const at = local(van.at);
    if (!van.parked || depots.length === 0) {
      places.set(van.id, at);
      continue;
    }
    const away = (d: Local) => Math.hypot(d[0] - at[0], d[1] - at[1]);
    const nearest = depots.reduce((best, d, i) => (away(d) < away(depots[best]!) ? i : best), 0);
    const index = parkedAt.get(nearest) ?? 0;
    parkedAt.set(nearest, index + 1);
    const [de, dn] = parkingSpot(index, vanLength);
    places.set(van.id, [depots[nearest]![0] + de, depots[nearest]![1] + dn]);
  }
  return places;
}

/** The camera a view asks for. A followed van that is not on the table leaves the camera where it was. */
export function cameraFor(view: SceneView, local: (p: Point) => Local, vans: Map<string, Local>, width: number, height: number, fallback?: Camera): Camera {
  if ("fit" in view) return fitCamera(view.fit.map(local), width, height, view.shift);
  if ("around" in view) return aroundCamera(local(view.around), view.closeness, width, height, view.shift);
  const at = vans.get(view.follow) ?? (fallback ? ([fallback.east, fallback.north] as Local) : ([0, 0] as Local));
  return aroundCamera(at, view.closeness, width, height, view.shift);
}

/**
 * The customer in focus stands just beside its stop, so that a van parked at the door never hides it.
 * In metres, for the puck radius drawn.
 */
export const LIFTED = {
  /** The puck under the building: its radius, in puck radii. */
  plinth: 2.6,
  /** The building's scale, in puck radii: about a van's size. */
  building: 4.4,
  /** Where it stands from its stop, east and north, in puck radii: up and to the right of a van parked there and of its bubble. */
  away: [2.6, 6] as Local,
};
export const liftedSpot = (at: Local, puckRadius: number): Local => [at[0] + puckRadius * LIFTED.away[0], at[1] + puckRadius * LIFTED.away[1]];
/** Height of a lifted building's roof, for the same puck radius. */
export const liftedTop = (puckRadius: number) => puckRadius * (LIFTED.plinth * 0.5 + LIFTED.building * 1.36);

/** A parked van faces its depot. */
export const PARKED_HEADING = 45;

// ---------- City blocks ----------

export interface Block {
  at: Local;
  /** Along the street, across it, and up, in metres. */
  size: [number, number, number];
  /** Degrees clockwise from north, as the street runs. */
  heading: number;
}

/** A number from 0 to 1 that only depends on a place: the same city on every visit. */
const noise = (x: number, y: number) => {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Low white blocks lining our real road paths, so that a close view reads as a city and not as an empty table.
 * They are decoration, placed from the roads alone: never a customer's building, never on a road or a stop.
 */
export function cityBlocks(streets: Local[][], avoid: Local[]): Block[] {
  const ROAD = 26;
  const SPOT = 46;
  const key = (p: Local, cell: number) => `${Math.floor(p[0] / cell)}:${Math.floor(p[1] / cell)}`;
  const road = new Set<string>();
  for (const path of streets) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]!;
      const b = path[i]!;
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let t = 0; t <= length; t += ROAD / 2) {
        const p: Local = [a[0] + ((b[0] - a[0]) * t) / Math.max(length, 1), a[1] + ((b[1] - a[1]) * t) / Math.max(length, 1)];
        for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) road.add(key([p[0] + dx * ROAD, p[1] + dy * ROAD], ROAD));
      }
    }
  }
  const taken = new Set<string>();
  const near = avoid.map((p) => key(p, SPOT * 2));
  const avoided = new Set(near);
  const blocks: Block[] = [];
  for (const path of streets) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]!;
      const b = path[i]!;
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (length < 40) continue;
      const along: Local = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
      const across: Local = [along[1], -along[0]];
      const heading = (Math.atan2(along[0], along[1]) * 180) / Math.PI;
      for (let t = 30; t < length - 20; t += 64) {
        for (const [side, row] of [[-1, 0], [1, 0], [-1, 1], [1, 1]] as const) {
          const r = noise(a[0] + t * side + row * 7, a[1] - t);
          if (row === 1 && r < 0.45) continue;
          const away = 70 + r * 14 + row * 72;
          const p: Local = [a[0] + along[0] * t + across[0] * away * side, a[1] + along[1] * t + across[1] * away * side];
          const cell = key(p, SPOT);
          if (r < 0.12 || road.has(key(p, ROAD)) || taken.has(cell) || avoided.has(key(p, SPOT * 2))) continue;
          taken.add(cell);
          const h = noise(p[0], p[1]);
          blocks.push({ at: p, size: [30 + h * 22, 26 + r * 16, 9 + h * h * 34], heading });
        }
      }
    }
  }
  return blocks;
}

/** Blocks rise from the ground as the camera comes closer than this many metres per pixel. */
export const BLOCKS_FROM = 7;
export const blockHeight = (scale: number) => Math.min(Math.max((BLOCKS_FROM - scale) / (BLOCKS_FROM * 0.55), 0), 1);
