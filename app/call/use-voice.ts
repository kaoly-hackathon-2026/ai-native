"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/** Plays the spoken answers, and says whether one is playing. Unlocked on the tap that starts the call, so phones let it play afterwards. */
export function useVoice() {
  const context = useRef<AudioContext | null>(null);
  const playing = useRef<AudioBufferSourceNode | null>(null);
  const [speaking, setSpeaking] = useState(false);

  // Leaving the page ends the voice with it.
  useEffect(
    () => () => {
      playing.current = null;
      void context.current?.close();
      context.current = null;
    },
    [],
  );

  const unlock = useCallback(() => {
    context.current ??= new AudioContext();
    void context.current.resume();
  }, []);

  const stop = useCallback(() => {
    playing.current?.stop();
    playing.current = null;
    setSpeaking(false);
  }, []);

  const play = useCallback(async (audio: ArrayBuffer) => {
    const ctx = context.current;
    if (!ctx) return;
    const buffer = await ctx.decodeAudioData(audio);
    if (context.current !== ctx) return;
    playing.current?.stop();
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => {
      if (playing.current !== source) return;
      playing.current = null;
      setSpeaking(false);
    };
    source.start();
    playing.current = source;
    setSpeaking(true);
  }, []);

  return useMemo(() => ({ speaking, unlock, play, stop }), [speaking, unlock, play, stop]);
}
