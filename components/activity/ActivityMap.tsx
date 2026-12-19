"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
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

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();

/** Full-size map of the visits. Marks are drawn on the GPU, so a week of visits stays smooth on a laptop. */
export function ActivityMap({ points, links, fit, onPick }: { points: MapPoint[]; links: MapLink[]; fit: [number, number][]; onPick: (id: string) => void }) {
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const pick = useRef(onPick);
  useEffect(() => {
    pick.current = onPick;
  }, [onPick]);

  useEffect(() => {
    let cancelled = false;
    const create = async () => {
      const { Map: Maplibre, setWorkerUrl, getVersion } = await import("maplibre-gl");
      if (cancelled || !element.current) return;
      setWorkerUrl(`${location.origin}/activity/worker?v=${getVersion()}`);
      const instance = new Maplibre({ container: element.current, style: MAP_STYLE, center: [2.6, 47.2], zoom: 5, attributionControl: { compact: true }, cooperativeGestures: false });
      map.current = instance;
      instance.on("error", (event) => {
        if (!instance.isStyleLoaded() && !instance.getSource("stops")) setFailed(true);
        console.warn("map", event.error?.message);
      });
      instance.on("load", () => {
        const ink = token("ink");
        const line = token("muted");
        instance.addSource("links", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        instance.addSource("stops", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        instance.addLayer({ id: "links", type: "line", source: "links", paint: { "line-color": line, "line-width": 2, "line-dasharray": [2, 2] } });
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

  const fitKey = fit.map((c) => c.join(",")).join(";");
  useEffect(() => {
    if (!ready || !map.current || fit.length === 0) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [first] = fit as [[number, number], ...[number, number][]];
    const bounds = fit.reduce<[[number, number], [number, number]]>(
      (box, [lon, lat]) => [[Math.min(box[0][0], lon), Math.min(box[0][1], lat)], [Math.max(box[1][0], lon), Math.max(box[1][1], lat)]],
      [[first[0], first[1]], [first[0], first[1]]],
    );
    map.current.fitBounds(bounds, { padding: 56, maxZoom: 13, duration: reduced ? 0 : 500 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key stands for the content of `fit`
  }, [fitKey, ready]);

  return (
    <div className="relative size-full min-h-72 bg-surface">
      <div className="absolute inset-0">
        <div ref={element} className="size-full" role="img" aria-label="Map of the visits" />
      </div>
      {failed && <p className="absolute inset-x-6 top-6 rounded-card bg-page px-5 py-4 text-muted">The map could not load. The decisions beside it still work.</p>}
    </div>
  );
}
