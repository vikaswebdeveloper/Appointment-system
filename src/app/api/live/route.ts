import { NextResponse } from "next/server";
import { apiUser } from "@/lib/session";
import { subscribe, subscriberCount, type LiveEvent } from "@/lib/live";
import { expireStaleHolds } from "@/lib/booking";
import { clientIp, rateLimit } from "@/lib/security";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Server-Sent Events stream of live booking changes.
 *  - /api/live?place=<id>  public: only "this place's availability changed" (no customer data)
 *  - /api/live?owner=1     owner only: every change, with details for notifications
 */

/** Open streams per client IP and in total (each stream holds a connection and memory). */
const MAX_STREAMS_PER_IP = 6;
const MAX_STREAMS_TOTAL = 2000;
/** Streams are closed after this long; the browser reconnects (EventSource retry) and is re-authorised. */
const MAX_STREAM_MS = 30 * 60_000;

const open = (globalThis as unknown as { __slotlyLiveOpen?: Map<string, number> }).__slotlyLiveOpen ?? new Map<string, number>();
(globalThis as unknown as { __slotlyLiveOpen?: Map<string, number> }).__slotlyLiveOpen = open;
const totalOpen = () => [...open.values()].reduce((a, b) => a + b, 0);

// While anyone is watching, release expired payment holds every 30 s so freed slots appear live.
const g = globalThis as unknown as { __slotlyLiveSweep?: ReturnType<typeof setInterval> };
function ensureSweeper() {
  if (g.__slotlyLiveSweep) return;
  g.__slotlyLiveSweep = setInterval(() => {
    if (subscriberCount() === 0) {
      clearInterval(g.__slotlyLiveSweep);
      g.__slotlyLiveSweep = undefined;
      return;
    }
    void expireStaleHolds();
  }, 30_000);
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const placeId = url.searchParams.get("place");
  const ownerStream = url.searchParams.get("owner") === "1";

  const ip = clientIp(req.headers);
  if (!rateLimit(`live:${ip}`, 60, 60_000).ok) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  if (ownerStream) {
    const user = await apiUser();
    if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
    if (user.role !== "OWNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  } else if (!placeId || !/^[a-z0-9]{8,40}$/i.test(placeId)) {
    return NextResponse.json({ error: "Invalid place" }, { status: 400 });
  }

  if ((open.get(ip) ?? 0) >= MAX_STREAMS_PER_IP || totalOpen() >= MAX_STREAMS_TOTAL) {
    return NextResponse.json({ error: "Too many open connections" }, { status: 429, headers: { "Retry-After": "30" } });
  }
  open.set(ip, (open.get(ip) ?? 0) + 1);
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    const n = (open.get(ip) ?? 1) - 1;
    if (n <= 0) open.delete(ip);
    else open.set(ip, n);
  };

  const encoder = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const write = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };
      const send = (data: unknown) => write(`data: ${JSON.stringify(data)}\n\n`);

      const unsubscribe = subscribe((event: LiveEvent) => {
        if (ownerStream) return send(event);
        if (event.scope === "place" && event.placeId === placeId) {
          // Public subscribers never receive owner-only details.
          send({ scope: event.scope, placeId: event.placeId, dates: event.dates, kind: event.kind });
        }
      });
      const ping = setInterval(() => write(`: ping\n\n`), 25_000);
      // Close long-lived streams; EventSource reconnects and the request is authorised again.
      const lifetime = setTimeout(() => {
        cleanup();
        try {
          controller.close();
        } catch {}
      }, MAX_STREAM_MS);
      cleanup = () => {
        clearInterval(ping);
        clearTimeout(lifetime);
        unsubscribe();
        release();
      };
      req.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {}
      });
      write(`retry: 5000\n\n`);
      send({ scope: "system", kind: "ready" });
      ensureSweeper();
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
