"use client";

import { useCallback, useEffect, useState } from "react";
import type { ClientEvent } from "./events";
import type { LiveEvent } from "./types";

const REFRESH_MS = 2000;

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error);
  return body as T;
}

/** Follows the shared state and lets the page write to it. */
export function useLiveEvents(author: string) {
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    try {
      setEvents((await call<{ events: LiveEvent[] }>("/api/state", { signal })).events);
      setError(null);
    } catch (e) {
      if (!signal?.aborted) setError(e instanceof Error ? e.message : "Connection lost.");
    }
  }, []);

  useEffect(() => {
    const stop = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const loop = async () => {
      if (!document.hidden) await refresh(stop.signal);
      if (!stop.signal.aborted) timer = setTimeout(loop, REFRESH_MS);
    };
    void loop();
    return () => {
      stop.abort();
      clearTimeout(timer);
    };
  }, [refresh]);

  const send = useCallback(
    async (event: ClientEvent) => {
      const saved = await call<LiveEvent>("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ author, event }),
      });
      await refresh();
      return saved;
    },
    [author, refresh],
  );

  return { events, error, send, refresh };
}
