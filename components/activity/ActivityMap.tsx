"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as MapLibreMap, Marker } from "maplibre-gl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Snowflake } from "@/components/ui/Snowflake";
import { MAP_STYLE } from "@/lib/map";

export type MarkState = "scheduled" | "in_progress" | "waiting" | "done" | "logged";

export interface MapPoint {
  id: string;
  lon: number;
  lat: number;
  color: string;
  urgent: boolean;
  state: MarkState;
  /** Part of the decision being looked at. */
  involved: boolean;
}

export interface MapLink {
  from: [number, number];
  to: [number, number];
}

/** Room kept free around the visits, in pixels: a floating panel may cover one side of the map. */
export interface MapInset {
  top: number;
  right: number;
  bottom: number;
  left: number;
}
const EVEN: MapInset = { top: 56, right: 56, bottom: 56, left: 56 };

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();

/** Full-size map of the visits. Marks are drawn on the GPU, so a week of visits stays smooth on a laptop. */
export function ActivityMap({ points, links, fit, onPick, inset = EVEN }: { points: MapPoint[]; links: MapLink[]; fit: [number, number][]; onPick: (id: string) => void; inset?: MapInset }) {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const makeMarker = useRef<((element: HTMLElement) => Marker) | null>(null);
  const rings = useRef<Marker[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const pick = useRef(onPick);
  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);

  useEffect(() => {
    let cancelled = false;
    const create = async () => {
      const { Map: Maplibre, Marker: MapMarker, setWorkerUrl, getVersion } = await import("maplibre-gl");
      if (cancelled || !element.current) return;
      makeMarker.current = (ring) => new MapMarker({ element: ring });
      setWorkerUrl(`${location.origin}/activity/worker?v=${getVersion()}`);
      const instance = new Maplibre({ container: element.current, style: MAP_STYLE, center: [2.6, 47.2], zoom: 5, attributionControl: { compact: true }, cooperativeGestures: false });
      map.current = instance;
      instance.on("error", (event) => {
        if (!instance.isStyleLoaded() && !instance.getSource("stops")) setFailed(true);
        console.warn("map", event.error?.message);
      });
      instance.on("load", () => {
        const ink = token("ink");
        instance.addSource("links", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        instance.addSource("stops", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        // One thick line per visit that moves, on a white edge: it reads at a glance.
        instance.addLayer({ id: "links-edge", type: "line", source: "links", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": token("page"), "line-width": 9, "line-opacity": 0.9 } });
        instance.addLayer({ id: "links", type: "line", source: "links", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": token("accent"), "line-width": 4.5 } });
        // A soft halo around what the open decision is about, then a white edge that lifts every mark off the map.
        instance.addLayer({
          id: "stops-halo",
          type: "circle",
          source: "stops",
          filter: ["==", ["get", "involved"], true],
          paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 12, 11, 26], "circle-color": token("accent"), "circle-opacity": 0.16 },
        });
        instance.addLayer({
          id: "stops-edge",
          type: "circle",
          source: "stops",
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, ["case", ["get", "urgent"], 7, 5.5], 11, ["+", ["case", ["get", "urgent"], 13, 10], ["case", ["get", "involved"], 3, 0]]],
            "circle-color": token("page"),
            "circle-opacity": 0.95,
          },
        });
        instance.addLayer({
          id: "stops",
          type: "circle",
          source: "stops",
          paint: {
            "circle-radius": [
              "interpolate", ["linear"], ["zoom"],
              5, ["case", ["get", "urgent"], 4.5, 3],
              11, ["+", ["case", ["get", "urgent"], 9, 6], ["case", ["get", "involved"], 3, 0]],
            ],
            "circle-color": ["case", ["==", ["get", "state"], "waiting"], token("page"), ["==", ["get", "state"], "done"], token("line"), ["==", ["get", "state"], "logged"], token("accent"), ["get", "color"]],
            "circle-stroke-color": ["case", ["==", ["get", "state"], "done"], token("muted"), ["get", "urgent"], ink, ["get", "color"]],
            "circle-stroke-width": ["case", ["==", ["get", "state"], "waiting"], 3, ["get", "urgent"], 2.5, 1.5],
            "circle-opacity": ["case", ["==", ["get", "state"], "done"], 0.8, 1],
          },
        });
        instance.on("click", "stops", (event) => {
          const id = event.features?.[0]?.properties?.id;
          if (typeof id === "string") pick.current(id);
        });
        instance.on("mouseenter", "stops", () => (instance.getCanvas().style.cursor = "pointer"));
        instance.on("mouseleave", "stops", () => (instance.getCanvas().style.cursor = ""));
        setReady(true);
      });
    };
    void create();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ready || !map.current) return;
    (map.current.getSource("stops") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: points.map((p) => ({ type: "Feature", geometry: { type: "Point", coordinates: [p.lon, p.lat] }, properties: { id: p.id, color: p.color, urgent: p.urgent, state: p.state, involved: p.involved } })),
    });
    (map.current.getSource("links") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: links.map((l) => ({ type: "Feature", geometry: { type: "LineString", coordinates: [l.from, l.to] }, properties: {} })),
    });
  }, [points, links, ready]);

  // The crafted moment: what just changed, or what the open decision moves, pulses once a second on the map.
  const pulsing = useMemo(() => points.filter((p) => p.involved).slice(0, 8), [points]);
  const pulseKey = pulsing.map((p) => `${p.id}:${p.lon}:${p.lat}`).join(";");
  useEffect(() => {
    if (!ready || !map.current || !makeMarker.current) return;
    rings.current = pulsing.map((p) => {
      const ring = document.createElement("span");
      ring.setAttribute("aria-hidden", "true");
      ring.className = "pointer-events-none block size-7 rounded-full border-2 border-accent motion-safe:animate-ring motion-reduce:opacity-0";
      return makeMarker.current!(ring).setLngLat([p.lon, p.lat]).addTo(map.current!);
    });
    return () => rings.current.forEach((ring) => ring.remove());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key stands for the content of `pulsing`
  }, [pulseKey, ready]);

  const fitKey = fit.map((c) => c.join(",")).join(";");
  useEffect(() => {
    if (!ready || !map.current || fit.length === 0) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [first] = fit as [[number, number], ...[number, number][]];
    const bounds = fit.reduce<[[number, number], [number, number]]>(
      (box, [lon, lat]) => [[Math.min(box[0][0], lon), Math.min(box[0][1], lat)], [Math.max(box[1][0], lon), Math.max(box[1][1], lat)]],
      [[first[0], first[1]], [first[0], first[1]]],
    );
    map.current.fitBounds(bounds, { padding: inset, maxZoom: 13, duration: reduced ? 0 : 700 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key stands for the content of `fit`
  }, [fitKey, ready, inset.top, inset.right, inset.bottom, inset.left]);

  return (
    <div className="relative size-full min-h-72 bg-surface">
      <div className={`absolute inset-0 transition-opacity duration-500 ${ready && !failed ? "opacity-100" : "opacity-0"}`}>
        <div ref={element} className="size-full" role="img" aria-label="Map of the visits" />
      </div>
      {!ready && !failed && (
        <div role="status" aria-label="Loading the map" className="absolute inset-0 grid animate-fade place-items-center [animation-delay:300ms]">
          <Snowflake size={56} turn />
        </div>
      )}
      {failed && <FlatField points={points} links={links} fit={fit} inset={inset} onPick={onPick} />}
    </div>
  );
}

const FIELD = { width: 1000, height: 640 };

/** The same visits without the base map, when it cannot load: placed by position only, on a quiet dotted field. */
function FlatField({ points, links, fit, inset, onPick }: { points: MapPoint[]; links: MapLink[]; fit: [number, number][]; inset: MapInset; onPick: (id: string) => void }) {
  const place = useMemo(() => {
    const all = fit.length ? fit : points.map((p): [number, number] => [p.lon, p.lat]);
    if (all.length === 0) return null;
    const [west, east] = [Math.min(...all.map((c) => c[0])), Math.max(...all.map((c) => c[0]))];
    const [south, north] = [Math.min(...all.map((c) => c[1])), Math.max(...all.map((c) => c[1]))];
    const shrink = Math.cos((((south + north) / 2) * Math.PI) / 180);
    const margin = 90;
    const scale = Math.min((FIELD.width - 2 * margin) / Math.max((east - west) * shrink, 0.02), (FIELD.height - 2 * margin) / Math.max(north - south, 0.02));
    const [midLon, midLat] = [(west + east) / 2, (south + north) / 2];
    return ([lon, lat]: [number, number]) => [FIELD.width / 2 + (lon - midLon) * shrink * scale, FIELD.height / 2 - (lat - midLat) * scale] as const;
  }, [fit, points]);

  return (
    <div className="absolute inset-0 animate-fade" style={{ paddingTop: inset.top - 40, paddingRight: inset.right - 40, paddingBottom: inset.bottom - 40, paddingLeft: inset.left - 40 }}>
      <div aria-hidden className="dots absolute inset-0" />
      <div className="relative flex size-full flex-col gap-2">
        <p className="glass-thin mx-auto mt-2 max-w-md rounded-block px-5 py-3 text-center text-ink">The map could not load. Visits are placed by position only; the decisions beside it still work.</p>
        {place && (
          <svg viewBox={`0 0 ${FIELD.width} ${FIELD.height}`} className="min-h-0 w-full flex-1" role="img" aria-label="Visits, placed by position">
            {links.map((link, i) => {
              const [x1, y1] = place(link.from);
              const [x2, y2] = place(link.to);
              return (
                <g key={i} strokeLinecap="round">
                  <line x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-page" strokeWidth={14} />
                  <line x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-accent" strokeWidth={7} />
                </g>
              );
            })}
            {points.map((p) => {
              const [cx, cy] = place([p.lon, p.lat]);
              const r = (p.urgent ? 13 : 9) + (p.involved ? 4 : 0);
              const fill = p.state === "waiting" ? "var(--color-page)" : p.state === "done" ? "var(--color-line)" : p.state === "logged" ? "var(--color-accent)" : p.color;
              const stroke = p.state === "done" ? "var(--color-muted)" : p.urgent ? "var(--color-ink)" : p.color;
              return (
                <g key={p.id} onClick={() => onPick(p.id)} className="cursor-pointer">
                  {p.involved && <circle cx={cx} cy={cy} r={r + 16} className="fill-accent/15" />}
                  <circle cx={cx} cy={cy} r={r + 5} className="fill-page" />
                  <circle cx={cx} cy={cy} r={r} fill={fill} stroke={stroke} strokeWidth={p.state === "waiting" ? 5 : p.urgent ? 4 : 2.5} />
                </g>
              );
            })}
          </svg>
        )}
      </div>
    </div>
  );
}
