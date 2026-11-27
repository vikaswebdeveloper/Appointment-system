import crypto from "crypto";
import { NextResponse } from "next/server";
import { processOutbox, pruneSentEmails } from "@/lib/mail";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Backup trigger for hosts where servers don't stay running (serverless) or for an external cron.
 * Call: GET /api/cron/outbox with header "Authorization: Bearer <CRON_SECRET>".
 * Disabled (404) unless CRON_SECRET is set.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const given = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const result = await processOutbox(50);
  await pruneSentEmails();
  return NextResponse.json(result);
}
