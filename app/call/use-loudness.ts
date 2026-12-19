"use client";

import { useEffect, type RefObject } from "react";

/**
 * Writes the microphone's real loudness, from 0 to 1, in the CSS variable --loud of an element, many times a second.
 * No React state: the ring that follows the voice must not redraw the conversation.
 */
export function useLoudness(stream: MediaStream | null, target: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = target.current;
    if (!stream || !element) return;
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    let frame = 0;
    const read = () => {
      analyser.getByteTimeDomainData(samples);
      const power = samples.reduce((sum, sample) => sum + ((sample - 128) / 128) ** 2, 0) / samples.length;
      element.style.setProperty("--loud", Math.min(1, Math.sqrt(power) * 4).toFixed(3));
      frame = requestAnimationFrame(read);
    };
    read();
    return () => {
      cancelAnimationFrame(frame);
      element.style.removeProperty("--loud");
      void context.close();
    };
  }, [stream, target]);
}
