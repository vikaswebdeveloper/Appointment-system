"use client";

import { useEffect, useRef, useState } from "react";

export type LiveMessage = {
  scope: "place" | "owner" | "system";
  kind: string;
  placeId?: string;
  dates?: string[];
  detail?: Record<string, unknown>;
};

/**
 * Subscribe to /api/live Server-Sent Events.
 * - Bursts of events are batched into one `onChange` call (debounced).
 * - Safety net: also calls `onChange` every `pollMs` and when the tab becomes visible again,
 *   so the page stays fresh even if the stream drops (proxies, sleep, network changes).
 * Returns whether the stream is currently connected.
 */
export function useLive(url: string | null, onChange: (events: LiveMessage[]) => void, { debounceMs = 400, pollMs = 60_000 } = {}) {
  const [connected, setConnected] = useState(false);
  const handler = useRef(onChange);
  handler.current = onChange;

  useEffect(() => {
    if (!url) return;
    let queue: LiveMessage[] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    const flush = () => {
      const batch = queue;
      queue = [];
      handler.current(batch);
    };
    const enqueue = (m: LiveMessage) => {
      queue.push(m);
      clearTimeout(timer);
      timer = setTimeout(flush, debounceMs);
    };

    const es = new EventSource(url);
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false); // EventSource reconnects by itself
    es.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data) as LiveMessage;
        if (msg.scope === "system") return;
        enqueue(msg);
      } catch {}
    };

    const poll = setInterval(() => {
      if (document.visibilityState === "visible") handler.current([]);
    }, pollMs);
    const onVisible = () => document.visibilityState === "visible" && handler.current([]);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      es.close();
      clearTimeout(timer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      setConnected(false);
    };
  }, [url, debounceMs, pollMs]);

  return connected;
}
