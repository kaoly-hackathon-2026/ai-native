"use client";

import { useCallback, useRef, useState } from "react";

export type RecorderState = "idle" | "recording" | "refused" | "unsupported";

/** iPhones record mp4, Android webm: the first one the browser supports. */
const mimeType = () => ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((type) => MediaRecorder.isTypeSupported(type));

/** Records the microphone between two taps. */
export function useRecorder() {
  const [state, setState] = useState<RecorderState>("idle");
  /** The open microphone, while recording: the screen reads its loudness. */
  const [stream, setStream] = useState<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const finished = useRef<(audio: Blob) => void>(() => {});

  const start = useCallback(async () => {
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) return setState("unsupported");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return setState("refused");
    }
    const type = mimeType();
    const media = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const chunks: Blob[] = [];
    media.ondataavailable = (event) => chunks.push(event.data);
    media.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      finished.current(new Blob(chunks, { type: media.mimeType }));
    };
    media.start();
    recorder.current = media;
    setStream(stream);
    setState("recording");
  }, []);

  const stop = useCallback(
    () =>
      new Promise<Blob>((resolve) => {
        finished.current = resolve;
        recorder.current?.stop();
        recorder.current = null;
        setStream(null);
        setState("idle");
      }),
    [],
  );

  return { state, stream, start, stop };
}
