import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { BookingError } from "./booking";
import { apiUser } from "./session";
import { clientIp, rateLimit } from "./security";

const MAX_BODY_BYTES = 64 * 1024;

export function ok(data: unknown = { ok: true }, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400, headers?: Record<string, string>) {
  return NextResponse.json({ error: message }, { status, headers });
}

/**
 * Read a request body but stop as soon as it exceeds `maxBytes`, whether or not the client sent a
 * Content-Length header (chunked uploads cannot make the server buffer an unbounded body).
 */
export async function readBodyCapped(req: Request, maxBytes: number): Promise<Uint8Array> {
  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > maxBytes) throw new BookingError("Request is too large", 413);
  if (!req.body) return new Uint8Array(0);
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new BookingError("Request is too large", 413);
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

export async function parseBody<T extends z.ZodTypeAny>(req: Request, schema: T): Promise<z.infer<T>> {
  const text = new TextDecoder().decode(await readBodyCapped(req, MAX_BODY_BYTES));
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new BookingError("Invalid request body");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new BookingError(parsed.error.issues[0]?.message || "Invalid input");
  return parsed.data;
}

export class RateLimitError extends BookingError {
  constructor(public retryAfterSec: number) {
    super("Too many requests. Please wait a moment and try again.", 429);
  }
}

/** Throw a 429 when `key` exceeded its budget. */
export function limitOrThrow(key: string, cfg: { limit: number; windowMs: number }) {
  const r = rateLimit(key, cfg.limit, cfg.windowMs);
  if (!r.ok) throw new RateLimitError(r.retryAfterSec);
}

export function ipOf(req: Request) {
  return clientIp(req.headers);
}

/**
 * Wrap a route handler: known errors map to their status, Prisma "not found"/FK errors to 404/400,
 * and anything unexpected becomes a generic 500 (details are logged, never sent to the client).
 */
export function handle(fn: () => Promise<Response>) {
  return fn().catch((e: unknown) => {
    if (e instanceof RateLimitError) return fail(e.message, 429, { "Retry-After": String(e.retryAfterSec) });
    if (e instanceof BookingError) return fail(e.message, e.status);
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2025") return fail("Not found", 404);
      if (e.code === "P2003") return fail("Related record not found", 400);
      if (e.code === "P2002") return fail("This already exists", 409);
    }
    console.error("[api] unexpected error", e);
    return fail("Something went wrong. Please try again.", 500);
  });
}

export async function ownerOrThrow() {
  const u = await apiUser();
  if (!u) throw new BookingError("Please log in", 401);
  if (u.role !== "OWNER") throw new BookingError("Forbidden", 403);
  return u;
}

export async function userOrThrow() {
  const u = await apiUser();
  if (!u) throw new BookingError("Please log in", 401);
  return u;
}
