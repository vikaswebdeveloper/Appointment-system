import { NextResponse } from "next/server";
import { cachedImage, readImage, UPLOAD_NAME } from "@/lib/uploads";
import { clientIp, rateLimit } from "@/lib/security";

/** Serves uploaded place photos. Only exact random file names are accepted (no paths, no traversal). */
export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!UPLOAD_NAME.test(name)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  let img = cachedImage(name) ?? null;
  if (!img) {
    // Only cache misses reach B2 (cost and load), so only they are rate limited.
    if (!rateLimit(`img:${clientIp(req.headers)}`, 120, 60_000).ok) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "60" } });
    }
    img = await readImage(name);
    if (!img) return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return new NextResponse(new Uint8Array(img.data), {
    headers: {
      "Content-Type": img.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
