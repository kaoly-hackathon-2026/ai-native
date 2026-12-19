"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as MapLibreMap, Marker } from "maplibre-gl";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Tone } from "@/components/ui/Tag";
import { Snowflake } from "@/components/ui/Snowflake";
import { MAP_STYLE } from "@/lib/map";

type Point = [lon: number, lat: number];

/** A visit on the map: its colour is its state, never its technician. */
export interface MapPoint {
  id: string;
  lon: number;
  lat: number;
  tone: Tone;
  /** Part of what is selected: lifted with a ring. */
  involved: boolean;
}

/** A technician's day, in slot order ("main"), or a trip that a group would remove ("gone", dashed). */
export interface MapRoute {
  path: Point[];
  kind: "main" | "gone";
}

/** The name bubble pinned above the selected visit. */
export interface MapBubble {
  lon: number;
  lat: number;
  text: string;
}

/** Room kept free around the visits, in pixels: the floating panel covers part of the map. */
export interface MapInset {
  top: number;
  right: number;
  bottom: number;
  left: number;
}
const EVEN: MapInset = { top: 56, right: 56, bottom: 56, left: 56 };

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();
const TONE_TOKEN: Record<Tone, string> = { plain: "page", live: "live", kept: "kept", wait: "wait", lost: "lost" };

/** Full-size map of the day. Marks are drawn on the GPU; if the base map cannot load, the same marks are drawn on a quiet field. */
export function ActivityMap({
  points,
  routes,
  bubble,
  fit,
  onPick,
  inset = EVEN,
}: {
  points: MapPoint[];
  routes: MapRoute[];
  bubble: MapBubble | null;
  fit: Point[];
  onPick: (id: string) => void;
  inset?: MapInset;
}) {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const makeMarker = useRef<((element: HTMLElement, anchor: "center" | "bottom") => Marker) | null>(null);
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
      makeMarker.current = (el, anchor) => new MapMarker({ element: el, anchor });
      setWorkerUrl(`${location.origin}/activity/worker?v=${getVersion()}`);
      const instance = new Maplibre({ container: element.current, style: MAP_STYLE, center: [2.6, 47.2], zoom: 5, minZoom: 4, attributionControl: { compact: true }, cooperativeGestures: false });
      map.current = instance;
      instance.on("error", (event) => {
        if (!instance.isStyleLoaded() && !instance.getSource("stops")) setFailed(true);
        console.warn("map", event.error?.message);
      });
      instance.on("load", () => {
        const color = (tone: Tone) => token(TONE_TOKEN[tone]);
        const toneColor = ["match", ["get", "tone"], "live", color("live"), "kept", color("kept"), "wait", color("wait"), "lost", color("lost"), color("plain")];
        instance.addSource("routes", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        instance.addSource("stops", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        // The route is the thread of the product: thick, round, blue, on a white edge.
        instance.addLayer({ id: "route-edge", type: "line", source: "routes", filter: ["==", ["get", "kind"], "main"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": token("page"), "line-width": 13 } });
        instance.addLayer({ id: "route", type: "line", source: "routes", filter: ["==", ["get", "kind"], "main"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": color("live"), "line-width": 7 } });
        instance.addLayer({ id: "route-gone", type: "line", source: "routes", filter: ["==", ["get", "kind"], "gone"], layout: { "line-cap": "round" }, paint: { "line-color": token("muted"), "line-width": 3.5, "line-opacity": 0.6, "line-dasharray": [1.5, 2] } });
        // An urgent breakdown nobody started carries a wide soft halo; what is selected, a blue ring.
        instance.addLayer({ id: "stops-halo", type: "circle", source: "stops", filter: ["==", ["get", "tone"], "lost"], paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 14, 11, 28], "circle-color": color("lost"), "circle-opacity": 0.18 } });
        instance.addLayer({ id: "stops-ring", type: "circle", source: "stops", filter: ["==", ["get", "involved"], true], paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 10, 11, 18], "circle-color": "transparent", "circle-stroke-color": color("live"), "circle-stroke-width": 2.5 } });
        instance.addLayer({
          id: "stops",
          type: "circle",
          source: "stops",
          paint: {
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 5, 5, 11, 10],
            // Waiting is hollow, so it still differs without its colour.
            "circle-color": ["case", ["==", ["get", "tone"], "wait"], token("page"), toneColor] as never,
            "circle-stroke-color": ["case", ["==", ["get", "tone"], "plain"], token("ink"), ["==", ["get", "tone"], "wait"], color("wait"), token("page")] as never,
            "circle-stroke-width": ["case", ["==", ["get", "tone"], "wait"], 3.5, ["==", ["get", "tone"], "plain"], 1.5, 2.5],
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
      features: points.map((p) => ({ type: "Feature", geometry: { type: "Point", coordinates: [p.lon, p.lat] }, properties: { id: p.id, tone: p.tone, involved: p.involved } })),
    });
    (map.current.getSource("routes") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: routes.filter((r) => r.path.length > 1).map((r) => ({ type: "Feature", geometry: { type: "LineString", coordinates: r.path }, properties: { kind: r.kind } })),
    });
  }, [points, routes, ready]);

  const bubbleKey = bubble ? `${bubble.lon}:${bubble.lat}:${bubble.text}` : "";
  useEffect(() => {
    if (!ready || !map.current || !makeMarker.current || !bubble) return;
    const el = document.createElement("span");
    el.className = "pointer-events-none mb-4 block animate-pop rounded-full bg-ink px-3.5 py-1.5 text-sm font-medium whitespace-nowrap text-on-ink shadow-float";
    el.textContent = bubble.text;
    const marker = makeMarker.current(el, "bottom").setLngLat([bubble.lon, bubble.lat]).addTo(map.current);
    return () => void marker.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key stands for the bubble
  }, [bubbleKey, ready]);

  const fitKey = fit.map((c) => c.join(",")).join(";");
  useEffect(() => {
    if (!ready || !map.current || fit.length === 0) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [first] = fit as [Point, ...Point[]];
    const bounds = fit.reduce<[Point, Point]>(
      (box, [lon, lat]) => [
        [Math.min(box[0][0], lon), Math.min(box[0][1], lat)],
        [Math.max(box[1][0], lon), Math.max(box[1][1], lat)],
      ],
      [first, first],
    );
    map.current.fitBounds(bounds, { padding: inset, maxZoom: 13, duration: reduced ? 0 : 1200 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key stands for the content of `fit`
  }, [fitKey, ready, inset.top, inset.right, inset.bottom, inset.left]);

  return (
    <div className="relative size-full bg-[#e9f0f4]">
      <div className={`absolute inset-0 transition-opacity duration-500 ${ready && !failed ? "opacity-100" : "opacity-0"}`}>
        <div ref={element} className="size-full" role="img" aria-label="Map of the day's visits" />
      </div>
      {!ready && !failed && (
        <div role="status" aria-label="Loading the map" className="absolute inset-0 grid animate-fade place-items-center [animation-delay:300ms]">
          <Snowflake size={56} turn />
        </div>
      )}
      {failed && <FlatField points={points} routes={routes} bubble={bubble} fit={fit} inset={inset} onPick={onPick} />}
    </div>
  );
}

const TONE_FILL: Record<Tone, string> = { plain: "fill-page", live: "fill-live", kept: "fill-kept", wait: "fill-page", lost: "fill-lost" };
const TONE_STROKE: Record<Tone, string> = { plain: "stroke-ink", live: "stroke-page", kept: "stroke-page", wait: "stroke-wait", lost: "stroke-page" };

/** The same day without the base map, when it cannot load: placed by position only, on a quiet dotted field. */
function FlatField({ points, routes, bubble, fit, inset, onPick }: { points: MapPoint[]; routes: MapRoute[]; bubble: MapBubble | null; fit: Point[]; inset: MapInset; onPick: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 1000, height: 700 });
  useEffect(() => {
    if (!box.current) return;
    const watch = new ResizeObserver(([entry]) => entry && setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  const place = useMemo(() => {
    const all = fit.length ? fit : points.map((p): Point => [p.lon, p.lat]);
    if (all.length === 0) return null;
    const [west, east] = [Math.min(...all.map((c) => c[0])), Math.max(...all.map((c) => c[0]))];
    const [south, north] = [Math.min(...all.map((c) => c[1])), Math.max(...all.map((c) => c[1]))];
    const shrink = Math.cos((((south + north) / 2) * Math.PI) / 180);
    const free = { width: Math.max(size.width - inset.left - inset.right, 80), height: Math.max(size.height - inset.top - inset.bottom, 80) };
    const scale = Math.min(free.width / Math.max((east - west) * shrink, 0.01), free.height / Math.max(north - south, 0.01), 40_000);
    const [midLon, midLat] = [(west + east) / 2, (south + north) / 2];
    const [cx, cy] = [inset.left + free.width / 2, inset.top + free.height / 2];
    return ([lon, lat]: Point) => [cx + (lon - midLon) * shrink * scale, cy - (lat - midLat) * scale] as const;
  }, [fit, points, size, inset.left, inset.right, inset.top, inset.bottom]);

  const at = bubble && place ? place([bubble.lon, bubble.lat]) : null;
  return (
    <div ref={box} className="absolute inset-0 animate-fade">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(rgb(83_99_108/0.2)_1px,transparent_1.4px)] bg-size-[18px_18px]" />
      {place && (
        <svg width={size.width} height={size.height} className="absolute inset-0" role="img" aria-label="Visits, placed by position">
          {routes.map((route, i) => {
            const d = route.path.map((p, j) => `${j ? "L" : "M"}${place(p).join(" ")}`).join(" ");
            return route.kind === "main" ? (
              <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d={d} className="stroke-page" strokeWidth={14} />
                <path d={d} className="stroke-live" strokeWidth={7} />
              </g>
            ) : (
              <path key={i} d={d} fill="none" className="stroke-muted" strokeOpacity={0.6} strokeWidth={3.5} strokeDasharray="5 7" strokeLinecap="round" />
            );
          })}
          {points.map((p) => {
            const [x, y] = place([p.lon, p.lat]);
            return (
              <g key={p.id} onClick={() => onPick(p.id)} className="cursor-pointer">
                {p.tone === "lost" && <circle cx={x} cy={y} r={24} className="fill-lost/20" />}
                {p.involved && <circle cx={x} cy={y} r={15} fill="none" className="stroke-live" strokeWidth={2.5} />}
                <circle cx={x} cy={y} r={8} className={`${TONE_FILL[p.tone]} ${TONE_STROKE[p.tone]}`} strokeWidth={p.tone === "wait" ? 3.5 : p.tone === "plain" ? 1.5 : 2.5} />
              </g>
            );
          })}
        </svg>
      )}
      <p className="glass-thin absolute top-20 right-4 max-w-64 rounded-block px-3 py-2 text-sm text-ink min-[900px]:top-24 min-[900px]:max-w-72">The base map could not load: visits are placed by position only.</p>
      {at && bubble && (
        <span
          className={`pointer-events-none absolute -translate-y-full animate-pop rounded-full bg-ink px-3.5 py-1.5 text-sm font-medium whitespace-nowrap text-on-ink shadow-float ${at[0] > size.width - 160 ? "-translate-x-full" : at[0] < 160 ? "" : "-translate-x-1/2"}`}
          style={{ left: at[0], top: at[1] - 18 }}
        >
          {bubble.text}
        </span>
      )}
    </div>
  );
}
