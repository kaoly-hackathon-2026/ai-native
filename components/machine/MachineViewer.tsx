"use client";

import type { Material } from "three";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Snowflake } from "@/components/ui/Snowflake";
import type { AnchorName } from "./kit";

export interface MachineFact {
  /** Where on the machine the fact is pinned. Each anchor is used once. */
  anchor: AnchorName;
  label: string;
  value: string;
}

/** The corner each fact rests in, around the machine. */
const SLOTS = ["top-2 left-0 sm:top-8 sm:left-4", "top-2 right-0 sm:top-12 sm:right-4 text-right", "bottom-12 left-0 sm:bottom-16 sm:left-4", "bottom-12 right-0 sm:bottom-20 sm:right-4 text-right"];

const START = -0.62;
const PITCH = { rest: 0.3, min: 0.08, max: 0.62 };

/**
 * A machine you can turn with a finger, with its main facts pinned to it by thin lines.
 * The model is drawn by the browser (three.js), loaded after the page's text. Without WebGL, or for a type we have not drawn,
 * the same facts are shown as plain blocks: nothing is lost.
 */
export function MachineViewer({ type, facts, hint, loadingText }: { type: string; facts: MachineFact[]; hint: string; loadingText: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const lines = useRef<(SVGGElement | null)[]>([]);
  const shown = useRef(facts);
  const remeasure = useRef(() => {});
  /** Which corner each anchor's fact rests in: chosen per machine so that the lines do not cross when it faces us. */
  const [corner, setCorner] = useState<Record<AnchorName, number>>({ tech: 0, plate: 1, base: 2, front: 3 });
  const [mode, setMode] = useState<"loading" | "live" | "still">("loading");
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    shown.current = facts;
    remeasure.current();
  }, [facts, corner, mode]);

  useEffect(() => {
    const box = stage.current;
    const surface = canvas.current;
    if (!box || !surface) return;
    let gone = false;
    let stop = () => {};

    void (async () => {
      try {
        const [THREE, { buildMachine }, { makePalette }] = await Promise.all([import("three"), import("./models"), import("./kit")]);
        if (gone) return;
        const style = getComputedStyle(document.documentElement);
        const palette = makePalette((name) => style.getPropertyValue(`--color-${name}`).trim());
        const model = buildMachine(type, palette);
        if (!model) return setMode("still");

        const lite = document.documentElement.classList.contains("lite");
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const renderer = new THREE.WebGLRenderer({ canvas: surface, alpha: true, antialias: !lite, powerPreference: "low-power" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 2));

        const scene = new THREE.Scene();
        scene.add(new THREE.HemisphereLight(0xffffff, 0xb9cfdb, 2.5));
        const sun = new THREE.DirectionalLight(0xffffff, 1.5);
        sun.position.set(-1.6, 2.6, 2.4);
        scene.add(sun);

        // The machine turns around its own middle.
        const pivot = new THREE.Group();
        const bounds = new THREE.Box3().setFromObject(model.group);
        const middle = bounds.getCenter(new THREE.Vector3());
        const size = bounds.getSize(new THREE.Vector3());
        model.group.position.set(-middle.x, -middle.y, -middle.z);
        pivot.add(model.group);

        // A soft shadow on the floor, drawn once.
        const shade = document.createElement("canvas");
        shade.width = shade.height = 128;
        const pen = shade.getContext("2d");
        if (pen) {
          const fade = pen.createRadialGradient(64, 64, 6, 64, 64, 64);
          fade.addColorStop(0, "rgba(40,83,107,0.34)");
          fade.addColorStop(0.55, "rgba(40,83,107,0.1)");
          fade.addColorStop(1, "rgba(40,83,107,0)");
          pen.fillStyle = fade;
          pen.fillRect(0, 0, 128, 128);
        }
        const shadow = new THREE.CanvasTexture(shade);
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }));
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -size.y / 2 - 0.002;
        floor.scale.set(size.x * 2 + 0.5, size.z * 2 + 0.5, 1);
        pivot.add(floor);
        scene.add(pivot);

        const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
        const reach = Math.hypot(size.x, size.y, size.z) / 2;
        let width = 0;
        let height = 0;
        let pitch = PITCH.rest;
        const frames: { x: number; y: number; w: number; h: number }[] = [];

        const aim = () => {
          const half = THREE.MathUtils.degToRad(camera.fov) / 2;
          const tight = Math.min(half, Math.atan(Math.tan(half) * camera.aspect));
          // Narrow screens keep their facts above and below the machine, wide ones beside it.
          const room = camera.aspect < 1 ? 1.34 : 1.28;
          const distance = (reach / Math.sin(tight)) * room;
          camera.position.set(0, Math.sin(pitch) * distance, Math.cos(pitch) * distance);
          camera.lookAt(0, 0, 0);
        };
        const measure = () => {
          width = box.clientWidth;
          height = box.clientHeight;
          renderer.setSize(width, height, false);
          camera.aspect = width / Math.max(height, 1);
          camera.updateProjectionMatrix();
          aim();
          labels.current.forEach((label, i) => {
            if (label) frames[i] = { x: label.offsetLeft, y: label.offsetTop, w: label.offsetWidth, h: label.offsetHeight };
          });
          dirty = true;
        };

        let yaw = calm ? START : START - 1.9;
        let entered = calm ? 1 : 0;
        let spin = 0;
        let dragging = false;
        let idleSince = 0;
        let dirty = true;
        let visible = true;
        let frame = 0;
        let before = performance.now();
        const point = new THREE.Vector3();
        const seenFrom = new THREE.Vector3();
        const centre = new THREE.Vector3();

        const draw = () => {
          pivot.rotation.y = yaw;
          const scale = 0.9 + 0.1 * entered;
          pivot.scale.setScalar(scale);
          renderer.render(scene, camera);
          centre.set(0, 0, 0).applyMatrix4(camera.matrixWorldInverse);
          shown.current.forEach((fact, i) => {
            const line = lines.current[i];
            const at = frames[i];
            if (!line || !at) return;
            point.copy(model.anchors[fact.anchor]);
            model.group.localToWorld(point);
            const depth = seenFrom.copy(point).applyMatrix4(camera.matrixWorldInverse).z;
            point.project(camera);
            const x = (point.x * 0.5 + 0.5) * width;
            const y = (-point.y * 0.5 + 0.5) * height;
            // The line leaves the label from the point closest to the machine.
            const fromX = Math.min(Math.max(x, at.x + 10), at.x + at.w - 10);
            const fromY = y < at.y ? at.y : y > at.y + at.h ? at.y + at.h : Math.min(Math.max(y, at.y), at.y + at.h);
            const [path, dot, ring] = line.children as unknown as [SVGLineElement, SVGCircleElement, SVGCircleElement];
            path.setAttribute("x1", fromX.toFixed(1));
            path.setAttribute("y1", fromY.toFixed(1));
            path.setAttribute("x2", x.toFixed(1));
            path.setAttribute("y2", y.toFixed(1));
            for (const mark of [dot, ring]) {
              mark.setAttribute("cx", x.toFixed(1));
              mark.setAttribute("cy", y.toFixed(1));
            }
            // A fact whose anchor has turned away stays, quieter.
            line.style.opacity = entered < 1 ? "0" : depth < centre.z - reach * 0.18 ? "0.22" : "1";
          });
        };

        const wake = () => {
          if (frame || !visible) return;
          before = performance.now();
          frame = requestAnimationFrame(tick);
        };
        const tick = (now: number) => {
          // Nothing runs while the machine is out of sight.
          frame = visible ? requestAnimationFrame(tick) : 0;
          const step = Math.min((now - before) / 1000, 0.05);
          before = now;
          if (entered < 1) {
            entered = Math.min(entered + step / 1.3, 1);
            const eased = 1 - (1 - entered) ** 4;
            yaw = START - 1.9 * (1 - eased);
            dirty = true;
          } else if (!dragging) {
            if (Math.abs(spin) > 0.02) {
              yaw += spin * step;
              // The same glide at 60 or 120 images a second.
              spin *= 0.94 ** (step * 60);
              dirty = true;
            } else if (!calm && now - idleSince > 2200) {
              // Slow in front, quicker when it shows its back: the facts stay readable most of the time.
              const away = (1 - Math.cos(yaw - START)) / 2;
              yaw += (0.16 + 0.55 * away) * step;
              dirty = true;
            }
          }
          if (dirty) {
            dirty = false;
            draw();
          }
        };

        let lastX = 0;
        let lastY = 0;
        let movedAt = 0;
        const down = (event: PointerEvent) => {
          dragging = true;
          [lastX, lastY] = [event.clientX, event.clientY];
          surface.setPointerCapture(event.pointerId);
          entered = 1;
          spin = 0;
          setTouched(true);
        };
        const move = (event: PointerEvent) => {
          if (!dragging) return;
          const dx = event.clientX - lastX;
          const dy = event.clientY - lastY;
          [lastX, lastY] = [event.clientX, event.clientY];
          yaw += dx * 0.009;
          spin = dx * 0.5;
          movedAt = performance.now();
          if (event.pointerType === "mouse") {
            pitch = Math.min(Math.max(pitch + dy * 0.005, PITCH.min), PITCH.max);
            aim();
          }
          dirty = true;
        };
        const up = () => {
          dragging = false;
          idleSince = performance.now();
          // Held still before letting go: it stays where the finger left it.
          if (idleSince - movedAt > 80) spin = 0;
        };
        const keys = (event: KeyboardEvent) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          yaw += event.key === "ArrowLeft" ? -0.2 : 0.2;
          idleSince = performance.now();
          entered = 1;
          dirty = true;
          setTouched(true);
        };
        const lost = (event: Event) => {
          event.preventDefault();
          setMode("still");
        };

        surface.addEventListener("pointerdown", down);
        surface.addEventListener("pointermove", move);
        surface.addEventListener("pointerup", up);
        surface.addEventListener("pointercancel", up);
        surface.addEventListener("keydown", keys);
        surface.addEventListener("webglcontextlost", lost);
        const resize = new ResizeObserver(measure);
        resize.observe(box);
        const watch = new IntersectionObserver(([entry]) => {
          visible = entry?.isIntersecting ?? true;
          dirty = true;
          wake();
        });
        watch.observe(box);
        measure();
        remeasure.current = measure;

        // Each fact goes to the corner closest to its anchor, with the machine in its resting pose.
        pivot.rotation.y = START;
        pivot.updateMatrixWorld(true);
        camera.updateMatrixWorld(true);
        const names: AnchorName[] = ["tech", "plate", "base", "front"];
        const seen = names.map((name) => model.group.localToWorld(model.anchors[name].clone()).project(camera));
        const corners = [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const;
        let best: number[] = [0, 1, 2, 3];
        let least = Infinity;
        const tryOrder = (order: number[], left: number[]) => {
          if (left.length === 0) {
            const cost = order.reduce((sum, slot, i) => sum + Math.hypot(seen[i]!.x * 2.2 - corners[slot]![0], seen[i]!.y * 2.2 - corners[slot]![1]), 0);
            if (cost < least) [least, best] = [cost, order];
            return;
          }
          for (const slot of left) tryOrder([...order, slot], left.filter((other) => other !== slot));
        };
        tryOrder([], [0, 1, 2, 3]);
        setCorner({ tech: best[0]!, plate: best[1]!, base: best[2]!, front: best[3]! });
        setMode("live");
        wake();

        stop = () => {
          cancelAnimationFrame(frame);
          remeasure.current = () => {};
          resize.disconnect();
          watch.disconnect();
          surface.removeEventListener("pointerdown", down);
          surface.removeEventListener("pointermove", move);
          surface.removeEventListener("pointerup", up);
          surface.removeEventListener("pointercancel", up);
          surface.removeEventListener("keydown", keys);
          surface.removeEventListener("webglcontextlost", lost);
          scene.traverse((item) => {
            if (!(item instanceof THREE.Mesh)) return;
            item.geometry.dispose();
            (item.material as Material).dispose();
          });
          shadow.dispose();
          renderer.dispose();
          // Browsers keep few graphics contexts: give this one back as soon as its canvas has left the page.
          setTimeout(() => {
            if (!surface.isConnected) renderer.forceContextLoss();
          });
        };
        if (gone) stop();
      } catch {
        // No WebGL, or the model could not load: the facts are shown without it.
        if (!gone) setMode("still");
      }
    })();

    return () => {
      gone = true;
      stop();
    };
  }, [type]);

  if (mode === "still") {
    return (
      <dl className="stagger grid grid-cols-2 gap-3">
        {facts.map((fact) => (
          <div key={fact.anchor} className="rounded-block bg-surface px-4 py-3">
            <dt className="text-sm text-muted">{fact.label}</dt>
            <dd className="font-medium">{fact.value}</dd>
          </div>
        ))}
      </dl>
    );
  }

  return (
    <div ref={stage} className="relative h-[30rem] select-none sm:h-[32rem] lg:h-[36rem]">
      <div aria-hidden className="dots absolute inset-x-[8%] inset-y-[6%]" />
      <canvas
        ref={canvas}
        tabIndex={0}
        role="img"
        aria-label={`${type}. ${hint}`}
        className={`absolute inset-0 size-full cursor-grab touch-pan-y rounded-card transition-opacity duration-700 active:cursor-grabbing ${mode === "live" ? "opacity-100" : "opacity-0"}`}
      />
      {mode === "loading" && (
        <p role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-muted">
          <Snowflake size={56} turn />
          {loadingText}
        </p>
      )}
      <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
        {facts.map((fact, i) => (
          <g key={fact.anchor} ref={(node) => void (lines.current[i] = node)} className="transition-opacity duration-500" style={{ opacity: 0 }}>
            <line className="stroke-ink/70" strokeWidth={1.25} strokeLinecap="round" />
            <circle r={4} className="fill-page stroke-ink" strokeWidth={1.5} />
            <circle r={4} className="origin-center animate-ring fill-none stroke-accent [transform-box:fill-box]" strokeWidth={1.5} style={{ animationDelay: `${i * 450}ms` }} />
          </g>
        ))}
      </svg>
      <dl className={mode === "live" ? "stagger" : "invisible"}>
        {facts.map((fact, i) => (
          <div key={fact.anchor} ref={(node) => void (labels.current[i] = node)} className={`glass-thin absolute max-w-[46%] rounded-block px-3.5 py-2.5 sm:max-w-56 sm:px-4 sm:py-3 ${SLOTS[corner[fact.anchor]] ?? ""}`} style={{ animationDelay: `${900 + i * 110}ms` }}>
            <dt className="text-sm text-muted">{fact.label}</dt>
            <dd className="leading-snug font-medium text-pretty">{fact.value}</dd>
          </div>
        ))}
      </dl>
      {mode === "live" && (
        <p aria-hidden className={`glass-thin pointer-events-none absolute bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-1.5 text-sm text-muted transition-opacity duration-500 ${touched ? "opacity-0" : "opacity-100"}`}>
          <Icon name="rotate" size={18} />
          {hint}
        </p>
      )}
    </div>
  );
}
