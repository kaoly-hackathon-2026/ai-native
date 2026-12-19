"use client";

import { useEffect, type RefObject } from "react";

/**
 * Follows the real loudness of the voice on a live microphone stream and writes it to an element's scale,
 * straight to the style so the page does not render sixty times a second. Still under reduced motion.
 */
export function useLoudness(stream: MediaStream | null, target: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = target.current;
    if (!stream || !element || typeof AudioContext === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    let smooth = 0;
    let frame = 0;
    const tick = () => {
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (const sample of samples) sum += ((sample - 128) / 128) ** 2;
      const loudness = Math.min(1, Math.sqrt(sum / samples.length) * 5);
      // Rises fast, falls slowly: a voice, not a flicker.
      smooth = loudness > smooth ? loudness : smooth * 0.9;
      element.style.transform = `scale(${1 + smooth * 0.24})`;
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      cancelAnimationFrame(frame);
      element.style.transform = "";
      void context.close();
    };
  }, [stream, target]);
}
