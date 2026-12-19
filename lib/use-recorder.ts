"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type RecorderState = "idle" | "recording" | "refused" | "unsupported";

/** iPhones record mp4, Android webm: take the first one the browser supports. */
const mimeType = () => ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((type) => MediaRecorder.isTypeSupported(type));

const close = (stream: MediaStream) => stream.getTracks().forEach((track) => track.stop());

/** Records the microphone between two taps. Leaving the page always closes the microphone. */
export function useRecorder() {
  const [state, setState] = useState<RecorderState>("idle");
  /** The open microphone while recording, so the screen can show the voice's loudness without opening it twice. */
  const [stream, setStream] = useState<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  /** From the tap until the microphone opens or is refused: a second tap changes nothing. */
  const opening = useRef(false);
  const left = useRef(false);

  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
      if (recorder.current) close(recorder.current.stream);
      recorder.current = null;
    };
  }, []);

  const start = useCallback(async () => {
    if (opening.current || recorder.current) return;
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) return setState("unsupported");
    opening.current = true;
    try {
      const opened = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (left.current) return close(opened);
      const type = mimeType();
      const media = new MediaRecorder(opened, type ? { mimeType: type } : undefined);
      media.start();
      recorder.current = media;
      setStream(opened);
      setState("recording");
    } catch {
      setState("refused");
    } finally {
      opening.current = false;
    }
  }, []);

  /** Stops and hands over the recording. */
  const stop = useCallback(
    () =>
      new Promise<Blob>((resolve) => {
        const media = recorder.current;
        recorder.current = null;
        setStream(null);
        setState("idle");
        if (!media || media.state === "inactive") return resolve(new Blob());
        // The whole recording arrives in one piece, just before "stop".
        let audio = new Blob([], { type: media.mimeType });
        media.ondataavailable = (event) => (audio = event.data);
        media.onstop = () => {
          close(media.stream);
          resolve(audio);
        };
        media.stop();
      }),
    [],
  );

  return { state, stream, start, stop };
}
