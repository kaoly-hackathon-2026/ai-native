"use client";

import { useEffect, useMemo, useRef, type MouseEvent } from "react";
import { endOf, vanAt, type Point } from "@/lib/replay/timeline";
import { closest, stopLook, type ReplayMapProps, type StopLook } from "./map-props";

const WIDTH = 1000;
const MARGIN = 60;
const LOOK: Record<StopLook, { r: number; className: string }> = {
  waiting: { r: 5, className: "fill-page stroke-muted" },
  done: { r: 6, className: "fill-ink" },
  lost: { r: 14, className: "fill-alert" },
  kept: { r: 14, className: "fill-accent" },
};

/** The same day without tiles or 3D: shown first, and kept on devices that cannot draw the full map. */
export function FlatMap({ visits, vans, clock, version, focus, onPick, minute }: ReplayMapProps & { minute: number }) {
  const svg = useRef<SVGSVGElement>(null);
  const marks = useRef(new Map<string, SVGGElement>());

  const { place, height, roads } = useMemo(() => {
    const points: Point[] = [...visits.map((v): Point => [v.lon, v.lat]), ...vans.flatMap((v) => v.legs.map((l) => l.path[0]!))];
    const [west, east] = [Math.min(...points.map((p) => p[0])), Math.max(...points.map((p) => p[0]))];
    const [south, north] = [Math.min(...points.map((p) => p[1])), Math.max(...points.map((p) => p[1]))];
    const shrink = Math.cos((((south + north) / 2) * Math.PI) / 180);
    const scale = (WIDTH - 2 * MARGIN) / ((east - west) * shrink);
    const place = ([lon, lat]: Point): Point => [Math.round(MARGIN + (lon - west) * shrink * scale), Math.round(MARGIN + (north - lat) * scale)];
    return {
      place,
      height: Math.round((north - south) * scale + 2 * MARGIN),
      roads: vans.flatMap((v) => v.legs.map((l) => `M${l.path.map((p) => place(p).join(" ")).join("L")}`)).join(""),
    };
  }, [visits, vans]);

  useEffect(() => {
    const draw = () => {
      for (const van of vans) {
        const { at, heading } = vanAt(van, clock.minute);
        const [x, y] = place(at);
        marks.current.get(van.id)?.setAttribute("transform", `translate(${x} ${y}) rotate(${Math.round(heading)})`);
      }
    };
    draw();
    clock.listeners.add(draw);
    return () => void clock.listeners.delete(draw);
  }, [vans, clock, place]);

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

  return (
    <svg ref={svg} viewBox={`0 0 ${WIDTH} ${height}`} className="size-full cursor-pointer overflow-visible" aria-hidden onClick={pick}>
      <path d={roads} className="fill-none stroke-line" strokeWidth={4} strokeLinejoin="round" />
      {visits.toSorted((a, b) => a.lost - b.lost || endOf(a) - endOf(b)).map((v) => {
        const { r, className } = LOOK[stopLook(v, minute, version)];
        const [cx, cy] = place([v.lon, v.lat]);
        return <circle key={v.id} cx={cx} cy={cy} r={focus?.id === v.id ? r * 1.6 : r} strokeWidth={2} className={className} />;
      })}
      {vans.map((van) => {
        const { at, heading } = vanAt(van, minute);
        return (
          <g key={van.id} ref={(node) => void (node ? marks.current.set(van.id, node) : marks.current.delete(van.id))} transform={`translate(${place(at).join(" ")}) rotate(${Math.round(heading)})`}>
            <rect x={-8} y={-15} width={16} height={30} rx={5} className="fill-accent stroke-page" strokeWidth={2} />
            <rect x={-5} y={-10} width={10} height={5} rx={1.5} className="fill-page" />
          </g>
        );
      })}
    </svg>
  );
}
