import { EventEmitter } from "events";
import { formatInTimeZone } from "date-fns-tz";
import { BUSINESS_TZ } from "./config";

/**
 * In-process live event bus (powers /api/live Server-Sent Events).
 * Stored on globalThis so every route bundle in the same server process shares one bus.
 * Single-instance only: when running several app instances, back publish/subscribe with Redis pub/sub.
 */
export type LiveEvent =
  | {
      scope: "place";
      placeId: string;
      /** Affected calendar dates (YYYY-MM-DD, business timezone). Empty = could affect any date. */
      dates: string[];
      kind: "held" | "released" | "booked" | "cancelled" | "place-updated";
      /** Owner-only details (never sent to public subscribers). */
      detail?: Record<string, unknown>;
    }
  | { scope: "owner"; kind: "ticket" | "ticket-resolved" | "message"; detail?: Record<string, unknown> };

type Bus = EventEmitter;
const g = globalThis as unknown as { __slotlyLiveBus?: Bus };
const bus: Bus =
  g.__slotlyLiveBus ??
  (g.__slotlyLiveBus = (() => {
    const e = new EventEmitter();
    e.setMaxListeners(0);
    return e;
  })());

export function publish(event: LiveEvent) {
  try {
    bus.emit("event", event);
  } catch (e) {
    console.warn("[live] publish failed", (e as Error).message);
  }
}

export function subscribe(listener: (e: LiveEvent) => void) {
  bus.on("event", listener);
  return () => {
    bus.off("event", listener);
  };
}

export function subscriberCount() {
  return bus.listenerCount("event");
}

export function datesOf(starts: Date[]) {
  return Array.from(new Set(starts.map((d) => formatInTimeZone(d, BUSINESS_TZ, "yyyy-MM-dd"))));
}

/** Announce that availability at a place changed on the given slot start times. */
export function publishPlace(placeId: string, starts: Date[], kind: Extract<LiveEvent, { scope: "place" }>["kind"], detail?: Record<string, unknown>) {
  publish({ scope: "place", placeId, dates: datesOf(starts), kind, detail });
}
