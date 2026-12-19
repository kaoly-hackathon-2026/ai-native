"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ClientEvent } from "./events";
import type { LiveEvent } from "./types";

const REFRESH_MS = 2000;

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const body = await response.json().catch(() => null);
  if (!response.ok || body === null) throw new Error(body?.error ?? "The connection was lost.");
  return body as T;
}

const same = (a: LiveEvent[], b: LiveEvent[]) => a.length === b.length && a.every((event, i) => event.id === b[i]!.id);

/** Follows the shared state and lets the page write to it. */
export function useLiveEvents(author: string) {
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  /** Requests are numbered: an answer that arrives after a newer one is dropped. */
  const asked = useRef(0);
  const shown = useRef(0);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    const turn = ++asked.current;
    try {
      const { events: latest } = await call<{ events: LiveEvent[] }>("/api/state", { signal });
      if (turn < shown.current) return;
      shown.current = turn;
      // Nothing new: the same list is kept, so no screen redraws for nothing.
      setEvents((known) => (same(known, latest) ? known : latest));
      setError(null);
    } catch (e) {
      if (!signal?.aborted) setError(e instanceof TypeError || !(e instanceof Error) ? "The connection was lost." : e.message);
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
    // Back on this tab: what changed meanwhile shows at once.
    const back = () => !document.hidden && void refresh(stop.signal);
    document.addEventListener("visibilitychange", back);
    return () => {
      stop.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", back);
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
