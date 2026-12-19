"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { DrawnVan, Engine, Pins } from "./engine";
import { pixelOf, type Camera, type Local, type Place, type Point, type SceneFrame, type SceneRoute, type SceneStop, type SceneVan, type SceneView } from "./geo";
import { IsoStill } from "./IsoStill";

export type { Pins } from "./engine";
export type { Place, Point, SceneFrame, SceneRoute, SceneStop, SceneVan, SceneView, Tone } from "./geo";

export interface IsoSceneProps {
  /** The quiet background: every road path we own. */
  streets: Point[][];
  /** One per branch: the vans park in rows in front of it. */
  depots: Point[];
  stops: SceneStop[];
  /** The towns with the most visits. Six at most are shown. */
  places?: Place[];
  /** Changing it glides the camera in about 1.2 s. */
  view: SceneView;
  /** Called on each drawn image: what moves. Leave it out for a still scene. */
  frame?: () => SceneFrame;
  /** False while the film waits: the scene then draws only when something changes. */
  moving?: boolean;
  /** For a still scene: its routes and vans. */
  routes?: SceneRoute[];
  vans?: SceneVan[];
  onPick?: (stopId: string) => void;
  /** The live scene has drawn its first image. */
  onReady?: () => void;
  /** No live scene on this device: the still picture stays. */
  onFail?: () => void;
  /** After each drawn image of the live scene: pin HTML to a stop or a point. */
  onDrawn?: (pins: Pins) => void;
  className?: string;
  style?: CSSProperties;
}

/** The ground fades into the page on all four sides: no visible edge. */
const FADE: CSSProperties = {
  maskImage: "linear-gradient(to right, transparent, #000 7%, #000 93%, transparent), linear-gradient(to bottom, transparent, #000 8%, #000 90%, transparent)",
  maskComposite: "intersect",
  WebkitMaskImage: "linear-gradient(to right, transparent, #000 7%, #000 93%, transparent), linear-gradient(to bottom, transparent, #000 8%, #000 90%, transparent)",
  WebkitMaskComposite: "source-in",
};

const NO_PLACES: Place[] = [];
/** The still picture leaves once the live scene has faded in over it. */
const FADE_MS = 700;
/** A browser that takes the graphics card back usually returns it at once; after this, the still picture takes over. */
const LOST_MS = 1500;

const canDraw = () => {
  if (document.documentElement.classList.contains("lite")) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return document.createElement("canvas").getContext("webgl2") !== null;
  } catch {
    return false;
  }
};

/**
 * Brévane's day as an architect's model on a table: pale streets, one thick blue route, pucks for customers, vans and their depot.
 * Drawn by three.js from our own data, with no map tile. The SVG still is shown first and stays where WebGL cannot run.
 */
export function IsoScene({ streets, depots, stops, places = NO_PLACES, view, frame, moving = Boolean(frame), routes, vans, onPick, onReady, onFail, onDrawn, className = "", style }: IsoSceneProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const names = useRef<(HTMLSpanElement | null)[]>([]);
  const engine = useRef<Engine | null>(null);
  const [mode, setMode] = useState<"still" | "loading" | "live">("still");
  const [size, setSize] = useState<[number, number]>([1280, 800]);
  /** What the still picture shows of a moving scene: its first moment, then the moment the live scene stopped. */
  const [held, setHeld] = useState(() => frame?.());
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    if (mode !== "live") return;
    const timer = setTimeout(() => setCovered(true), FADE_MS);
    return () => clearTimeout(timer);
  }, [mode]);

  // The latest props, read by the engine on every image without re-rendering.
  const latest = useRef({ frame, moving, routes, vans, view, places, onPick, onReady, onFail, onDrawn });
  useEffect(() => {
    latest.current = { frame, moving, routes, vans, view, places, onPick, onReady, onFail, onDrawn };
    engine.current?.invalidate();
  });

  useEffect(() => engine.current?.setStops(stops), [stops]);
  useEffect(() => engine.current?.setView(view), [view]);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => {
      const [w, h] = [Math.max(element.clientWidth, 1), Math.max(element.clientHeight, 1)];
      setSize((known) => (known[0] === w && known[1] === h ? known : [w, h]));
      engine.current?.invalidate();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const surface = canvas.current;
    const element = box.current;
    if (!surface || !element || !canDraw()) return;
    let gone = false;
    let started: Engine | null = null;
    setMode("loading");

    const place = (camera: Camera, width: number, height: number, local: (p: Point) => Local, van: DrawnVan | null, marks: [number, number][], pins: Pins) => {
      latest.current.onDrawn?.(pins);
      const pill = bubble.current;
      if (pill) {
        pill.hidden = !van;
        if (van) {
          pill.firstChild!.textContent = van.label ?? "";
          pill.style.transform = `translate(${van.x.toFixed(1)}px, ${van.y.toFixed(1)}px) translate(-50%, calc(-100% - 12px))`;
        }
      }
      const taken: [number, number][] = van ? [[van.x, van.y - 30]] : [];
      latest.current.places.slice(0, 6).forEach((p, i) => {
        const name = names.current[i];
        if (!name) return;
        const [e, n] = local(p.at);
        const [x, y] = pixelOf(camera, width, height, e, n);
        const free = x > 40 && x < width - 40 && y > 30 && y < height - 30 && taken.every(([tx, ty]) => Math.abs(tx - x) > 110 || Math.abs(ty - y) > 44) && marks.every(([mx, my]) => Math.abs(mx - x) > 44 || Math.abs(my - y) > 26);
        name.style.opacity = free ? "1" : "0";
        if (free) taken.push([x, y]);
        name.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) matrix(0.866, -0.5, 0.866, 0.5, 0, 0) translate(-50%, -50%)`;
      });
    };

    const giveUp = () => {
      if (gone) return;
      setHeld(latest.current.frame?.());
      setCovered(false);
      setMode("still");
      latest.current.onFail?.();
    };
    let waiting: ReturnType<typeof setTimeout>;
    const lost = (event: Event) => {
      event.preventDefault();
      waiting = setTimeout(giveUp, LOST_MS);
    };
    const restored = () => {
      clearTimeout(waiting);
      engine.current?.invalidate();
    };
    surface.addEventListener("webglcontextlost", lost);
    surface.addEventListener("webglcontextrestored", restored);

    void import("./engine").then(({ startEngine }) => {
      if (gone) return;
      try {
        started = startEngine({
          canvas: surface,
          streets,
          depots,
          stops,
          read: () => {
            const now = latest.current;
            return { frame: now.frame?.() ?? { vans: now.vans ?? [], routes: now.routes ?? [] }, view: now.view, animated: now.moving };
          },
          onDraw: place,
          onReady: () => {
            setMode("live");
            latest.current.onReady?.();
          },
        });
        engine.current = started;
        tabChange();
      } catch {
        giveUp();
      }
    }, giveUp);

    // Draw only what is seen.
    let onScreen = true;
    const tabChange = () => engine.current?.setVisible(onScreen && !document.hidden);
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = Boolean(entry?.isIntersecting);
      tabChange();
    });
    seen.observe(element);
    document.addEventListener("visibilitychange", tabChange);

    return () => {
      gone = true;
      clearTimeout(waiting);
      surface.removeEventListener("webglcontextlost", lost);
      surface.removeEventListener("webglcontextrestored", restored);
      seen.disconnect();
      document.removeEventListener("visibilitychange", tabChange);
      started?.dispose();
      engine.current = null;
    };
    // The static scene is built once; stops and view are passed on as they change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streets, depots]);

  const moves = Boolean(frame);
  const stillFrame = useMemo(() => (moves ? held : { vans: vans ?? [], routes: routes ?? [] }), [moves, held, vans, routes]);

  return (
    <div ref={box} className={`relative overflow-hidden bg-surface ${className}`} style={{ ...FADE, ...style }}>
      {/* Gone once hidden: redrawn behind the film, it would cost more than the film itself. */}
      {!(mode === "live" && covered) && (
        <div className={`absolute inset-0 transition-opacity duration-700 ${mode === "live" ? "opacity-0" : "opacity-100"}`}>
          <IsoStill streets={streets} depots={depots} stops={stops} places={places} view={view} frame={stillFrame} width={size[0]} height={size[1]} />
        </div>
      )}
      <canvas
        ref={canvas}
        aria-hidden
        className={`absolute inset-0 size-full transition-opacity duration-700 ${mode === "live" ? "opacity-100" : "opacity-0"} ${onPick ? "cursor-pointer" : ""}`}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const id = engine.current?.pick(event.clientX - rect.left, event.clientY - rect.top);
          if (id) latest.current.onPick?.(id);
        }}
      />
      {mode === "live" && (
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {places.slice(0, 6).map((p, i) => (
            <span key={p.name} ref={(node) => { names.current[i] = node; }} className="absolute top-0 left-0 text-[15px] font-medium whitespace-nowrap text-muted opacity-0 transition-opacity duration-300">
              {p.name}
            </span>
          ))}
          <div ref={bubble} hidden className="absolute top-0 left-0">
            <span className="block rounded-full bg-ink px-3.5 py-1.5 text-[15px] font-semibold whitespace-nowrap text-on-ink shadow-float" />
            <span className="absolute -bottom-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 rounded-[2px] bg-ink" />
          </div>
        </div>
      )}
    </div>
  );
}
