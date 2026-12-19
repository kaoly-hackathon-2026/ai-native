"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Text follows the film a few times a second; the scene reads `exact` on every image. */
const TEXT_EVERY = 1 / 10;

export function usePlayer(length: number) {
  const exact = useRef(0);
  const [second, setSecond] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let before = performance.now();
    let shown = exact.current;
    const tick = (now: number) => {
      // After a hidden tab, carry on from where we were. A slow device still keeps the film's real length.
      const step = Math.min((now - before) / 1000, 0.25);
      before = now;
      exact.current = Math.min(exact.current + step, length);
      if (exact.current - shown >= TEXT_EVERY || exact.current >= length) {
        shown = exact.current;
        setSecond(shown);
      }
      if (exact.current >= length) setPlaying(false);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, length]);

  const seek = useCallback((s: number) => {
    exact.current = Math.min(Math.max(s, 0), length);
    setSecond(exact.current);
  }, [length]);

  return { exact, second, playing, setPlaying, seek };
}
