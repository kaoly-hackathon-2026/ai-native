"use client";

import { useCallback, useRef, useState } from "react";

export type RecorderState = "idle" | "recording" | "refused" | "unsupported";

/** iPhones record mp4, Android webm: take the first one the browser supports. */
function mimeType() {
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((type) => MediaRecorder.isTypeSupported(type));
}

/** Records the microphone between two taps. The last recording stays in memory until a new one starts, so a failed upload can be retried. */
export function useRecorder() {
  const [state, setState] = useState<RecorderState>("idle");
  const recorder = useRef<MediaRecorder | null>(null);
  const finished = useRef<(audio: Blob) => void>(() => {});
  /** The microphone's stream while recording, so the screen can show the voice's loudness without opening the microphone twice. */
  const [stream, setStream] = useState<MediaStream | null>(null);

  const start = useCallback(async () => {
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setState("unsupported");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setState("refused");
      return;
    }
    const type = mimeType();
    const media = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const chunks: Blob[] = [];
    media.ondataavailable = (event) => chunks.push(event.data);
    media.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
      finished.current(new Blob(chunks, { type: media.mimeType }));
    };
    media.start();
    recorder.current = media;
    setStream(stream);
    setState("recording");
  }, []);

  /** Stops and hands over the recording. */
  const stop = useCallback(
    () =>
      new Promise<Blob>((resolve) => {
        finished.current = resolve;
        recorder.current?.stop();
        recorder.current = null;
        setState("idle");
      }),
    [],
  );

  return { state, start, stop, stream };
}
