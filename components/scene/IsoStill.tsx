import { memo } from "react";
import {
  blockHeight, cameraFor, cityBlocks, COS, growth, LIFTED, liftedSpot, makeLocal, PARKED_HEADING, pixelOf, placeVans, sceneCentre, SIN, SIZE, splitPath, type Camera, type Local, type Place, type Point, type SceneFrame,
  type SceneStop, type SceneView, type Tone,
} from "./geo";

export interface IsoStillProps {
  streets: Point[][];
  depots: Point[];
  stops: SceneStop[];
  places?: Place[];
  view: SceneView;
  /** What moves, at the moment shown. */
  frame?: SceneFrame;
  /** The size it is drawn for, in CSS pixels. Before it is measured, a laptop's. */
  width?: number;
  height?: number;
  /** Bubbles and place names: left out when the live scene draws its own. */
  labels?: boolean;
  className?: string;
}

const TONE_FILL: Record<Tone, string> = { plain: "#ffffff", live: "var(--color-live)", kept: "var(--color-kept)", lost: "var(--color-lost)", wait: "var(--color-wait)" };
const ON_SNOW = (share: number) => `color-mix(in srgb, var(--color-live) ${share}%, var(--color-surface))`;
const SHADOW = "#28536b";
const INK = "var(--color-ink)";

const line = (points: [number, number][]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

/** A box standing on the table, seen from above at an angle: its visible sides, then its top. */
function IsoBox({ camera, width, height, at, size, heading = 0, up = 0, top = "#ffffff", band, line: edge = true }: {
  camera: Camera; width: number; height: number; at: Local; size: [w: number, d: number, h: number]; heading?: number; up?: number; top?: string; band?: string; line?: boolean;
}) {
  const turn = (heading * Math.PI) / 180;
  const [w, d, h] = size;
  // Along the heading, and across it.
  const ahead: Local = [Math.sin(turn), Math.cos(turn)];
  const side: Local = [Math.cos(turn), -Math.sin(turn)];
  const corner = (a: number, s: number, z: number) =>
    pixelOf(camera, width, height, at[0] + ahead[0] * a * (d / 2) + side[0] * s * (w / 2), at[1] + ahead[1] * a * (d / 2) + side[1] * s * (w / 2), z);
  const ground = [corner(1, 1, up), corner(-1, 1, up), corner(-1, -1, up), corner(1, -1, up)];
  const roof = [corner(1, 1, up + h), corner(-1, 1, up + h), corner(-1, -1, up + h), corner(1, -1, up + h)];
  // A side is seen when it faces the camera, to the south-east.
  const faces: { from: number; to: number; normal: Local }[] = [
    { from: 0, to: 1, normal: side },
    { from: 1, to: 2, normal: [-ahead[0], -ahead[1]] },
    { from: 2, to: 3, normal: [-side[0], -side[1]] },
    { from: 3, to: 0, normal: ahead },
  ];
  return (
    <g stroke={edge ? INK : "none"} strokeWidth={1} strokeLinejoin="round">
      {faces
        .filter(({ normal }) => normal[0] - normal[1] > 0.01)
        .map(({ from, to, normal }) => (
          <g key={from}>
            <path d={`${line([ground[from]!, ground[to]!, roof[to]!, roof[from]!])}Z`} fill={normal[0] > -normal[1] ? "#e4eef3" : "#d3e2ea"} />
            {band && Math.abs(normal[0] * side[0] + normal[1] * side[1]) > 0.5 && (
              <path d={line([0.42, 0.42].map((k, i) => { const a = i ? to : from; return [ground[a]![0] + (roof[a]![0] - ground[a]![0]) * k, ground[a]![1] + (roof[a]![1] - ground[a]![1]) * k] as [number, number]; }))} stroke={band} strokeWidth={2.5} />
            )}
          </g>
        ))}
      <path d={`${line(roof)}Z`} fill={top} />
    </g>
  );
}

/**
 * The same model as the live scene, drawn as an SVG with the same isometric projection.
 * Shown at once, rendered on the server, and kept where WebGL is missing, the device is old or asks for less motion.
 * Costly to draw (every street and city block is a shape): it only redraws when what it shows changes.
 */
export const IsoStill = memo(function IsoStill({ streets, depots, stops, places = [], view, frame, width = 1280, height = 800, labels = true, className = "" }: IsoStillProps) {
  const local = makeLocal(sceneCentre(depots, stops));
  const depotsAt = depots.map(local);
  const vans = frame?.vans ?? [];
  const first = cameraFor(view, local, placeVans(vans, depotsAt, local, SIZE.van * 26), width, height);
  const g = growth(first.scale, width, height);
  const px = first.scale;
  const vanLength = SIZE.van * g * px;
  const vanPlaces = placeVans(vans, depotsAt, local, vanLength);
  const camera = cameraFor(view, local, vanPlaces, width, height);
  const at = (p: Local, up = 0) => pixelOf(camera, width, height, p[0], p[1], up);
  const path = (points: Point[]) => line(points.map((p) => at(local(p))));
  const routes = frame?.routes ?? [];
  const puck = (SIZE.puck / 2) * g;
  const toneOf = (stop: SceneStop) => frame?.stops?.[stop.id] ?? stop.tone;

  const bubble = vans.find((v) => v.followed && v.label);
  const vanMarks = vans.map((van) => at(vanPlaces.get(van.id)!));

  // Things standing on the table are drawn from the back to the front.
  const standing = [
    ...stops.map((stop) => ({ kind: "stop" as const, stop, y: at(local(stop.at))[1] })),
    ...vans.map((van) => ({ kind: "van" as const, van, y: at(vanPlaces.get(van.id)!)[1] })),
    ...depotsAt.map((depot, i) => ({ kind: "depot" as const, depot, i, y: at(depot)[1] })),
  ].sort((a, b) => a.y - b.y);
  const placed: [number, number][] = bubble ? [at(vanPlaces.get(bubble.id)!)] : [];
  const shownPlaces = places.slice(0, 6).filter((place) => {
    const [x, y] = at(local(place.at));
    const free = placed.every(([tx, ty]) => Math.abs(tx - x) > 110 || Math.abs(ty - 30 - y) > 44) && vanMarks.every(([mx, my]) => Math.abs(mx - x) > 44 || Math.abs(my - y) > 26);
    if (free) placed.push([x, y]);
    return free;
  });

  // City blocks rise as the camera comes close; only those in the window are drawn.
  const rise = blockHeight(px);
  const blocks = rise > 0
    ? cityBlocks(streets.map((s) => s.map(local)), stops.map((s) => local(s.at))).filter((b) => {
        const [x, y] = at(b.at);
        return x > -60 && x < width + 60 && y > -60 && y < height + 60;
      })
    : [];

  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" aria-hidden className={`block size-full ${className}`}>
      <defs>
        <radialGradient id="iso-halo">
          <stop offset="0" stopColor="var(--color-lost)" stopOpacity="0.5" />
          <stop offset="0.4" stopColor="var(--color-lost)" stopOpacity="0.3" />
          <stop offset="1" stopColor="var(--color-lost)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="iso-shadow">
          <stop offset="0" stopColor={SHADOW} stopOpacity="0.28" />
          <stop offset="1" stopColor={SHADOW} stopOpacity="0" />
        </radialGradient>
      </defs>

      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {streets.map((street, i) => <path key={`e${i}`} d={path(street)} style={{ stroke: "color-mix(in srgb, var(--color-line) 92%, var(--color-muted))" }} strokeWidth={(SIZE.street + 1.8) * g ** 0.6} />)}
        {streets.map((street, i) => <path key={`s${i}`} d={path(street)} stroke="#ffffff" strokeWidth={SIZE.street * g ** 0.6} />)}
        {routes.filter((r) => !r.main).map((r) => <path key={r.id} d={path(r.path)} style={{ stroke: ON_SNOW(25) }} strokeWidth={SIZE.otherRoute * g ** 0.7} />)}
      </g>

      {blocks.map((block, i) => (
        <IsoBox key={`b${i}`} camera={camera} width={width} height={height} at={block.at} size={[block.size[1], block.size[0], block.size[2] * rise]} heading={block.heading} line={false} />
      ))}

      {stops.filter((s) => toneOf(s) === "lost").map((stop) => {
        const [x, y] = at(local(stop.at));
        return <ellipse key={stop.id} cx={x} cy={y} rx={puck * 3.2} ry={puck * 3.2 * SIN} fill="url(#iso-halo)" />;
      })}

      {routes.filter((r) => r.main).map((r) => {
        const points = r.path.map(local);
        const [driven, ahead] = splitPath(points, r.done ?? 1);
        const width = SIZE.route * g ** 0.7;
        const draw = (part: Local[], up: number) => line(part.map((p) => at(p, up * px)));
        return (
          <g key={r.id} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={draw(points, 0)} stroke={SHADOW} strokeOpacity={0.14} strokeWidth={width * 1.4} transform="translate(2 2)" />
            {ahead.length > 1 && <path d={draw(ahead, 3)} style={{ stroke: ON_SNOW(36) }} strokeWidth={width} />}
            {driven.length > 1 && <path d={draw(driven, 3)} style={{ stroke: "var(--color-live)" }} strokeWidth={width} />}
          </g>
        );
      })}

      {standing.map((item) => {
        if (item.kind === "depot") {
          const size = (SIZE.depot / 2) * g * px;
          return <IsoBox key={`d${item.i}`} camera={camera} width={width} height={height} at={item.depot} size={[size * 2, size * 1.2, size * 0.42]} heading={90} />;
        }
        if (item.kind === "van") {
          const { van } = item;
          const length = vanLength * (van.followed ? 1.3 : 1);
          const place = vanPlaces.get(van.id)!;
          return <IsoBox key={`v${van.id}`} camera={camera} width={width} height={height} at={place} size={[length * 0.46, length, length * 0.45]} heading={van.parked ? PARKED_HEADING : van.heading} up={length * 0.06} band="var(--color-live)" />;
        }
        const { stop } = item;
        const tone = toneOf(stop);
        const r = puck * (stop.lifted ? LIFTED.plinth : 1);
        const spot = stop.lifted ? liftedSpot(local(stop.at), puck * px) : local(stop.at);
        const [x, y] = at(spot);
        const lift = r * 0.5 * COS;
        return (
          <g key={stop.id}>
            <ellipse cx={x + r * 0.5} cy={y + r * 0.3} rx={r * 1.6} ry={r * 1.6 * SIN} fill="url(#iso-shadow)" />
            {tone === "live" && <ellipse cx={x} cy={y} rx={r * 2} ry={r * 2 * SIN} fill="none" style={{ stroke: "var(--color-live)" }} strokeOpacity={0.5} strokeWidth={1.5} />}
            <path d={`M${x - r} ${y - lift}L${x - r} ${y}A${r} ${r * SIN} 0 0 0 ${x + r} ${y}L${x + r} ${y - lift}Z`} fill="#dfeaf0" stroke={INK} strokeWidth={1} />
            <ellipse cx={x} cy={y - lift} rx={r} ry={r * SIN} style={{ fill: TONE_FILL[tone] }} stroke={INK} strokeWidth={1} />
            {tone === "wait" && !stop.lifted && <ellipse cx={x} cy={y - lift} rx={r * 0.42} ry={r * 0.42 * SIN} fill="#ffffff" />}
            {tone === "kept" && !stop.lifted && <path d={`M${x - r * 0.45} ${y - lift}l${r * 0.3} ${r * 0.22}l${r * 0.55} -${r * 0.42}`} fill="none" stroke="#ffffff" strokeWidth={Math.max(r * 0.2, 1.5)} strokeLinecap="round" strokeLinejoin="round" />}
            {stop.lifted && (
              <IsoBox camera={camera} width={width} height={height} at={spot} size={[puck * px * LIFTED.building * 0.9, puck * px * LIFTED.building * 0.8, puck * px * LIFTED.building * 1.29]} heading={0} up={r * px * 0.5} />
            )}
          </g>
        );
      })}

      {labels && shownPlaces.map((place) => {
        const [x, y] = at(local(place.at));
        return (
          <text key={place.name} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) matrix(0.866 -0.5 0.866 0.5 0 0)`} textAnchor="middle" className="fill-muted text-[15px] font-medium">
            {place.name}
          </text>
        );
      })}

      {labels && bubble && (() => {
        const place = vanPlaces.get(bubble.id)!;
        const [x, y] = at(place, vanLength * 1.3 * 0.62);
        const text = bubble.label ?? "";
        const w = 22 + text.length * 9.5;
        return (
          <g transform={`translate(${x.toFixed(1)} ${(y - 14).toFixed(1)})`}>
            <rect x={-w / 2} y={-34} width={w} height={30} rx={15} style={{ fill: INK }} />
            <path d="M-7 -5L0 3L7 -5Z" style={{ fill: INK }} />
            <text x={0} y={-12} textAnchor="middle" className="fill-on-ink text-[15px] font-semibold">{text}</text>
          </g>
        );
      })()}
    </svg>
  );
});
