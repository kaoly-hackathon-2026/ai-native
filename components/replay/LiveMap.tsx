"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import * as maplibregl from "maplibre-gl";
import type { Map as MapLibreMap, StyleSpecification } from "maplibre-gl";
import { useEffect, useRef, type MouseEvent } from "react";
import { MAP_STYLE } from "@/lib/map";
import type { ReplayVisit } from "@/lib/replay/day";
import { vanAt, type Point } from "@/lib/replay/timeline";
import { makeLiveLayer, type LiveLayer } from "./live-layer";
import { closest, stopLook, type ReplayMapProps } from "./map-props";

maplibregl.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

const PITCH = 48;
/** How much closer the map moves on the visit being told. */
const CLOSE_UP = 2.2;

/** Share of the map kept free around the visits. The tilt squeezes the top and stretches the bottom. */
const MARGIN = { top: 0.2, bottom: 0.16, side: 0.06 };

function boundsOf(visits: ReplayVisit[]) {
  const bounds = new maplibregl.LngLatBounds();
  for (const visit of visits) bounds.extend([visit.lon, visit.lat]);
  return bounds;
}

/** The camera that shows the whole branch. */
function wholeDay(map: MapLibreMap, visits: ReplayVisit[]) {
  const { clientWidth: width, clientHeight: height } = map.getContainer();
  const padding = { top: height * MARGIN.top, bottom: height * MARGIN.bottom, left: width * MARGIN.side, right: width * MARGIN.side };
  const { center, zoom = map.getZoom() } = map.cameraForBounds(boundsOf(visits), { padding }) ?? {};
  return { center, zoom, pitch: PITCH, bearing: 0 };
}

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim();

/** The free base map in our own colours, with town names only. */
async function brandedStyle(): Promise<StyleSpecification> {
  const style = (await (await fetch(MAP_STYLE)).json()) as StyleSpecification;
  const [page, surface, line, muted] = ["page", "surface", "line", "muted"].map(token);
  style.layers = style.layers.filter((layer) => {
    if (layer.type === "symbol") return ["label_city", "label_city_capital", "label_town"].includes(layer.id);
    return layer.type !== "raster" && !/^(boundary|railway|aeroway|building|highway_path|road_)/.test(layer.id);
  });
  for (const layer of style.layers) {
    if (layer.type === "background") layer.paint = { "background-color": surface };
    if (layer.type === "fill") layer.paint = { "fill-color": layer.id === "water" ? line : surface };
    if (layer.type === "symbol") layer.paint = { "text-color": muted, "text-halo-color": surface, "text-halo-width": 1.5 };
    if (layer.type === "line") layer.paint = { ...layer.paint, "line-color": layer.id.includes("casing") || layer.id.startsWith("waterway") ? line : page } as typeof layer.paint;
  }
  return style;
}

/** The real map: roads, and one small 3D van per technician. */
export default function LiveMap({ visits, vans, clock, version, focus, onPick, minute, onReady, onFail }: ReplayMapProps & { minute: number; onReady: () => void; onFail: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLParagraphElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const layer = useRef<LiveLayer | null>(null);
  const focused = useRef(focus);
  const look = useRef({ minute, version });

  // The map is built once: the day does not change, only the clock does.
  useEffect(() => {
    let gone = false;
    const stopped = () => !gone && onFail();
    const repaint = () => map.current?.triggerRepaint();
    const bounds = boundsOf(visits);
    let farZoom = 0;
    const frame = () => {
      if (!map.current) return;
      const home = wholeDay(map.current, visits);
      farZoom = home.zoom;
      if (!focused.current) map.current.jumpTo(home);
    };

    brandedStyle()
      .then((style) => {
        if (gone || !box.current) return;
        const instance = new maplibregl.Map({ container: box.current, style, bounds, interactive: false, attributionControl: false, fadeDuration: 0, canvasContextAttributes: { antialias: true } });
        map.current = instance;
        frame();
        instance.on("resize", frame);
        instance.on("webglcontextlost", stopped);
        instance.on("load", () => {
          const before = instance.getStyle().layers.find((l) => l.type === "symbol")?.id;
          instance.addSource("roads", { type: "geojson", data: { type: "MultiLineString", coordinates: vans.flatMap((v) => v.legs.map((l) => l.path)) } });
          instance.addLayer({ id: "roads", type: "line", source: "roads", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": token("accent"), "line-opacity": 0.28, "line-width": 3 } }, before);
          const centre = bounds.getCenter().toArray() as Point;
          layer.current = makeLiveLayer({ map: instance, centre, farZoom: () => farZoom, visits, vans, clock });
          layer.current.paintStops((v) => stopLook(v, look.current.minute, look.current.version));
          instance.addLayer(layer.current);
          instance.on("render", () => {
            const visit = focused.current;
            if (!tag.current || !visit) return;
            const { x, y } = instance.project([visit.lon, visit.lat]);
            tag.current.style.transform = `translate(calc(${Math.round(x)}px - 50%), ${Math.round(y) + 18}px)`;
          });
          clock.listeners.add(repaint);
          instance.once("idle", () => !gone && onReady());
        });
      })
      .catch(stopped);

    return () => {
      gone = true;
      clock.listeners.delete(repaint);
      map.current?.remove();
      map.current = null;
    };
  }, [visits, vans, clock, onReady, onFail]);

  useEffect(() => {
    look.current = { minute, version };
    layer.current?.paintStops((v) => stopLook(v, minute, version));
    map.current?.triggerRepaint();
  }, [minute, version]);

  useEffect(() => {
    const instance = map.current;
    const was = focused.current;
    focused.current = focus;
    if (!instance || was?.id === focus?.id) return;
    const home = wholeDay(instance, visits);
    if (focus) instance.easeTo({ center: [focus.lon, focus.lat], zoom: home.zoom + CLOSE_UP, duration: 1400 });
    else instance.easeTo({ ...home, duration: 1200 });
  }, [focus, visits]);

  const pick = (event: MouseEvent) => {
    const instance = map.current;
    if (!instance || !box.current) return;
    const { left, top } = box.current.getBoundingClientRect();
    const [x, y] = [event.clientX - left, event.clientY - top];
    const onScreen = (point: Point, visitId: string) => ({ ...instance.project(point), visitId });
    const vanMarks = vans.map((van) => vanAt(van, clock.minute)).map(({ at, visitId }) => onScreen(at, visitId));
    const stopMarks = visits.map((v) => onScreen([v.lon, v.lat], v.id));
    const found = closest(vanMarks, x, y, 30) ?? closest(stopMarks, x, y, 22);
    if (found) onPick(found.visitId);
  };

  return (
    <div className="absolute inset-0 cursor-pointer" onClick={pick} aria-hidden>
      <div ref={box} className="size-full" />
      <p ref={tag} className={`absolute top-0 left-0 max-w-56 truncate rounded-full bg-ink px-4 py-2 text-sm font-medium text-on-ink shadow-float transition-opacity duration-300 ${focus ? "opacity-100" : "opacity-0"}`}>{focus?.customer}</p>
    </div>
  );
}
