"use client";

import { useEffect, useId, useMemo, useRef, useState, type MouseEvent } from "react";
import { endOf, vanAt, type Point } from "@/lib/replay/timeline";
import { closest, stopLook, type ReplayMapProps, type StopLook } from "./map-props";

/** Radius in pixels on a large map. Everything shrinks a little on a phone. */
const LOOK: Record<StopLook, { r: number; className: string }> = {
  waiting: { r: 3.5, className: "fill-page stroke-muted/70" },
  done: { r: 4.5, className: "fill-ink stroke-page" },
  lost: { r: 11, className: "fill-alert stroke-page" },
  kept: { r: 11, className: "fill-glow-high stroke-ink" },
};
const LARGE_MAP = 420;

/** The same day without tiles or 3D: shown first, and kept on devices that cannot draw the full map. */
export function FlatMap({ visits, vans, clock, version, focus, onPick, minute }: ReplayMapProps & { minute: number }) {
  const svg = useRef<SVGSVGElement>(null);
  const marks = useRef(new Map<string, SVGGElement>());
  const id = useId();
  // Drawn in real pixels, so the day fills whatever room it is given.
  const [box, setBox] = useState({ width: 640, height: 440 });

  useEffect(() => {
    if (!svg.current) return;
    const watcher = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;
      if (width > 0 && height > 0) setBox({ width: Math.round(width), height: Math.round(height) });
    });
    watcher.observe(svg.current);
    return () => watcher.disconnect();
  }, []);

  const size = Math.min(Math.max(Math.min(box.width, box.height) / LARGE_MAP, 0.6), 1.1);

  const { place, roads } = useMemo(() => {
    const points: Point[] = [...visits.map((v): Point => [v.lon, v.lat]), ...vans.flatMap((v) => v.legs.map((l) => l.path[0]!))];
    const [west, east] = [Math.min(...points.map((p) => p[0])), Math.max(...points.map((p) => p[0]))];
    const [south, north] = [Math.min(...points.map((p) => p[1])), Math.max(...points.map((p) => p[1]))];
    const shrink = Math.cos((((south + north) / 2) * Math.PI) / 180);
    const margin = 30 * size;
    const scale = Math.min((box.width - 2 * margin) / ((east - west) * shrink), (box.height - 2 * margin) / (north - south));
    const left = (box.width - (east - west) * shrink * scale) / 2;
    const top = (box.height - (north - south) * scale) / 2;
    const place = ([lon, lat]: Point): Point => [Math.round((left + (lon - west) * shrink * scale) * 10) / 10, Math.round((top + (north - lat) * scale) * 10) / 10];
    return { place, roads: vans.flatMap((v) => v.legs.map((l) => `M${l.path.map((p) => place(p).join(" ")).join("L")}`)).join("") };
  }, [visits, vans, box, size]);

  useEffect(() => {
    const draw = () => {
      for (const van of vans) {
        const { at, heading } = vanAt(van, clock.minute);
        const [x, y] = place(at);
        marks.current.get(van.id)?.setAttribute("transform", `translate(${x} ${y}) rotate(${Math.round(heading)}) scale(${size})`);
      }
    };
    draw();
    clock.listeners.add(draw);
    return () => void clock.listeners.delete(draw);
  }, [vans, clock, place, size]);

  const pick = (event: MouseEvent) => {
    const matrix = svg.current?.getScreenCTM()?.inverse();
    if (!matrix) return;
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
    const reach = 30 * matrix.a;
    const vanPoints = vans.map((v) => {
      const { at, visitId } = vanAt(v, clock.minute);
      const [px, py] = place(at);
      return { x: px, y: py, visitId };
    });
    const stopPoints = visits.map((v) => {
      const [px, py] = place([v.lon, v.lat]);
      return { x: px, y: py, visitId: v.id };
    });
    const found = closest(vanPoints, x, y, reach) ?? closest(stopPoints, x, y, reach);
    if (found) onPick(found.visitId);
  };

  const marked = visits
    .toSorted((a, b) => a.lost - b.lost || endOf(a) - endOf(b))
    .map((v) => {
      const [cx, cy] = place([v.lon, v.lat]);
      return { v, look: stopLook(v, minute, version), cx, cy, told: focus?.id === v.id };
    });
  const glow = version === "happened" ? "var(--color-glow-low)" : "var(--color-glow-high)";

  return (
    <svg ref={svg} viewBox={`0 0 ${box.width} ${box.height}`} className="size-full cursor-pointer overflow-visible" aria-hidden onClick={pick}>
      <defs>
        <radialGradient id={`${id}glow`}>
          <stop offset="0" stopColor={glow} stopOpacity="0.95" />
          <stop offset="0.55" stopColor={glow} stopOpacity="0.5" />
          <stop offset="1" stopColor={glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Roads as on a pale city map: a frost edge, a white bed. */}
      <path d={roads} className="fill-none stroke-line" strokeWidth={6.5 * size} strokeLinejoin="round" strokeLinecap="round" />
      <path d={roads} className="fill-none stroke-page" strokeWidth={3.5 * size} strokeLinejoin="round" strokeLinecap="round" />
      {/* Every glow first, so that none of them washes out a neighbour's mark. */}
      {marked.map(({ v, look, cx, cy, told }) => (look === "lost" || look === "kept") && <circle key={v.id} cx={cx} cy={cy} r={(told ? 64 : 36) * size} fill={`url(#${id}glow)`} />)}
      {marked.map(({ v, look, cx, cy, told }) => {
        const r = LOOK[look].r * size * (told ? 1.5 : 1);
        return (
          <g key={v.id}>
            {told && <circle cx={cx} cy={cy} r={r} className={`fill-none motion-safe:animate-ring ${look === "lost" ? "stroke-alert" : "stroke-ink"}`} strokeWidth={2.5} style={{ transformBox: "fill-box", transformOrigin: "center" }} />}
            <circle cx={cx} cy={cy} r={r} strokeWidth={look === "waiting" ? 1.5 : 2.5 * size} className={LOOK[look].className} />
            {look === "kept" && <path d="M-4.5 0.5l3 3 6-6.5" transform={`translate(${cx} ${cy}) scale(${(r / 11) * 1.05})`} className="fill-none stroke-ink" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />}
          </g>
        );
      })}
      {vans.map((van) => {
        const { at, heading } = vanAt(van, minute);
        return (
          <g key={van.id} ref={(node) => void (node ? marks.current.set(van.id, node) : marks.current.delete(van.id))} transform={`translate(${place(at).join(" ")}) rotate(${Math.round(heading)}) scale(${size})`}>
            <rect x={-9} y={-13} width={18} height={33} rx={7} className="fill-ink/12" />
            <rect x={-8} y={-16} width={16} height={32} rx={6} className="fill-accent stroke-page" strokeWidth={2} />
            <rect x={-5} y={-11} width={10} height={6} rx={2} className="fill-page" />
            <rect x={-4.5} y={-1.5} width={9} height={12} rx={2} className="fill-page/25" />
          </g>
        );
      })}
    </svg>
  );
}
