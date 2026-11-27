import { BookingError } from "@/lib/booking";
import { handle, limitOrThrow, ok, ownerOrThrow, readBodyCapped } from "@/lib/api";
import { MAX_UPLOAD_BYTES, saveImage } from "@/lib/uploads";

/** Owner uploads a place photo (multipart field "file"). Returns the URL to store in Place.imageUrl. */
export function POST(req: Request) {
  return handle(async () => {
    const owner = await ownerOrThrow();
    limitOrThrow(`upload:${owner.id}`, { limit: 20, windowMs: 10 * 60_000 });
    // Read at most 5 MB + room for the multipart framing, even if no Content-Length was sent.
    let raw: Uint8Array;
    try {
      raw = await readBodyCapped(req, MAX_UPLOAD_BYTES + 64 * 1024);
    } catch {
      throw new BookingError("Image must be 5 MB or smaller", 413);
    }
    let file: FormDataEntryValue | null;
    try {
      const form = await new Response(raw as BodyInit, { headers: { "content-type": req.headers.get("content-type") || "" } }).formData();
      file = form.get("file");
    } catch {
      throw new BookingError("Upload a file in the 'file' field");
    }
    if (!file || typeof file === "string") throw new BookingError("Choose an image to upload");
    if (file.size > MAX_UPLOAD_BYTES) throw new BookingError("Image must be 5 MB or smaller", 413);
    try {
      const saved = await saveImage(new Uint8Array(await file.arrayBuffer()));
      return ok(saved, 201);
    } catch (e) {
      throw new BookingError((e as Error).message);
    }
  });
}
