"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CLOSES, type Film } from "@/lib/replay/timeline";
import { makeClock, setClock } from "./clock";

/** Text does not need every frame: it follows the film a few times per second. */
const TEXT_EVERY = 1 / 15;
/** Above this many seconds per frame, over a few seconds, the device cannot keep up. */
const SLOW_FRAME = 0.09;
/** Longer frames come from a browser that slows a window down on purpose, not from a slow device. */
const PAUSED_FRAME = 0.5;

/** Plays the film. `onEnd` is only called when it ends by itself, `onSlow` at most once. */
export function useFilm(film: Film, { watchSpeed, onEnd, onSlow }: { watchSpeed: boolean; onEnd: () => void; onSlow: () => void }) {
  const [clock] = useState(() => makeClock(film.minuteAt(0)));
  const [second, setSecond] = useState(0);
  const [playing, setPlaying] = useState(false);
  const exact = useRef(0);

  const show = useCallback((s: number) => {
    exact.current = s;
    setClock(clock, film.minuteAt(s));
    setSecond(s);
  }, [clock, film]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let before = performance.now();
    let shown = exact.current;
    const speed = { time: 0, frames: 0 };

    const tick = (now: number) => {
      const step = (now - before) / 1000;
      before = now;
      if (watchSpeed && step < PAUSED_FRAME) {
        speed.time += step;
        speed.frames += 1;
        if (speed.time > 4) {
          if (speed.time / speed.frames > SLOW_FRAME) onSlow();
          speed.time = speed.frames = 0;
        }
      }
      // After a hidden tab, carry on from where we were.
      exact.current = Math.min(exact.current + (step > 2 ? 0 : step), film.length);
      setClock(clock, film.minuteAt(exact.current));
      if (exact.current - shown >= TEXT_EVERY || exact.current === film.length) {
        shown = exact.current;
        setSecond(shown);
      }
      if (exact.current === film.length) {
        setPlaying(false);
        onEnd();
      } else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, film, clock, watchSpeed, onEnd, onSlow]);

  return {
    clock, second, playing, setPlaying,
    minute: film.minuteAt(second),
    /** Moves the clock by hand, which pauses the film. */
    goTo: useCallback((minute: number) => {
      setPlaying(false);
      show(minute >= CLOSES ? film.length : film.secondAt(minute));
    }, [show, film]),
    restart: useCallback(() => {
      show(0);
      setPlaying(true);
    }, [show]),
  };
}
