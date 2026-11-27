import crypto from "crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectVersionsCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { prisma } from "./prisma";

/**
 * Place photo storage on Backblaze B2 (S3-compatible API), configured with B2_ENDPOINT, B2_KEY_ID,
 * B2_APPLICATION_KEY and B2_BUCKET. The bucket stays private; photos are streamed through
 * /api/uploads/[name], so the stored URL is `/api/uploads/<random name>`.
 * Photos are deleted when their place is deleted or when the owner replaces or removes the photo.
 */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const UPLOAD_NAME = /^[a-f0-9]{32}\.(jpg|png|webp)$/;
const URL_PREFIX = "/api/uploads/";
/** Objects are stored under this prefix in the bucket. */
const KEY_PREFIX = "places/";

const TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;
type Ext = keyof typeof TYPES;

/** Detect the real image type from the file's first bytes (never trust the name or the browser's MIME type). */
export function sniffImage(buf: Uint8Array): Ext | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => buf[i] === b)) return "png";
  if (buf.length >= 12 && String.fromCharCode(...buf.slice(0, 4)) === "RIFF" && String.fromCharCode(...buf.slice(8, 12)) === "WEBP") return "webp";
  return null;
}

/* ───────────────────────── Backblaze B2 ───────────────────────── */

type B2 = { client: Pick<S3Client, "send">; bucket: string };
let b2: B2 | null | undefined;

function createB2(): B2 | null {
  const { B2_ENDPOINT, B2_KEY_ID, B2_APPLICATION_KEY, B2_BUCKET } = process.env;
  if (!B2_ENDPOINT || !B2_KEY_ID || !B2_APPLICATION_KEY || !B2_BUCKET) return null;
  const endpoint = B2_ENDPOINT.startsWith("http") ? B2_ENDPOINT : `https://${B2_ENDPOINT}`;
  // The region is part of the endpoint: https://s3.<region>.backblazeb2.com
  const region = process.env.B2_REGION || /s3\.([a-z0-9-]+)\.backblazeb2\.com/.exec(endpoint)?.[1] || "us-west-004";
  const client = new S3Client({
    endpoint,
    region,
    credentials: { accessKeyId: B2_KEY_ID, secretAccessKey: B2_APPLICATION_KEY },
    // Only send/validate checksums when an operation requires them (B2 compatibility).
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return { client, bucket: B2_BUCKET };
}

function getB2() {
  if (b2 === undefined) b2 = createB2();
  return b2;
}
/** Tests only: replace the B2 client (pass null to simulate "not configured"). */
export function __setB2(v: B2 | null | undefined) {
  b2 = v;
}

/* ───────────────────────── Save / read / delete ───────────────────────── */

export async function saveImage(buf: Uint8Array) {
  const ext = sniffImage(buf);
  if (!ext) throw new Error("Only JPEG, PNG or WebP images are allowed");
  if (buf.length > MAX_UPLOAD_BYTES) throw new Error("Image must be 5 MB or smaller");
  const name = `${crypto.randomBytes(16).toString("hex")}.${ext}`;
  const s = getB2();
  if (!s) {
    console.error("[uploads] photo storage is not configured (set the B2_* values in .env)");
    throw new Error("Photo storage is not configured. Please try again later.");
  }
  await s.client.send(
    new PutObjectCommand({
      Bucket: s.bucket,
      Key: KEY_PREFIX + name,
      Body: buf,
      ContentType: TYPES[ext],
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return { name, url: URL_PREFIX + name };
}

/* In-memory cache of served photos. Names are random and never reused, so a cached copy never goes stale;
   it keeps repeat views from turning into B2 downloads. Least recently used photos are dropped first. */
type Img = { data: Uint8Array; type: string };
const CACHE_MAX_BYTES = 64 * 1024 * 1024;
const cg = globalThis as unknown as { __slotlyImgCache?: Map<string, Img>; __slotlyImgCacheBytes?: number };
const cache = (cg.__slotlyImgCache ??= new Map<string, Img>());

export function cachedImage(name: string): Img | undefined {
  const img = cache.get(name);
  if (img) {
    cache.delete(name); // mark as recently used
    cache.set(name, img);
  }
  return img;
}
function remember(name: string, img: Img) {
  if (img.data.byteLength > CACHE_MAX_BYTES / 8) return;
  forget(name);
  cache.set(name, img);
  cg.__slotlyImgCacheBytes = (cg.__slotlyImgCacheBytes ?? 0) + img.data.byteLength;
  for (const [k] of cache) {
    if ((cg.__slotlyImgCacheBytes ?? 0) <= CACHE_MAX_BYTES) break;
    forget(k);
  }
}
function forget(name: string) {
  const v = cache.get(name);
  if (!v) return;
  cache.delete(name);
  cg.__slotlyImgCacheBytes = (cg.__slotlyImgCacheBytes ?? 0) - v.data.byteLength;
}

export async function readImage(name: string): Promise<Img | null> {
  if (!UPLOAD_NAME.test(name)) return null;
  const hit = cachedImage(name);
  if (hit) return hit;
  const type = TYPES[name.split(".").pop() as Ext];
  const s = getB2();
  if (!s) return null;
  try {
    const r = await s.client.send(new GetObjectCommand({ Bucket: s.bucket, Key: KEY_PREFIX + name }));
    if (!r.Body) return null;
    const img = { data: await r.Body.transformToByteArray(), type };
    remember(name, img);
    return img;
  } catch (e) {
    const status = (e as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
    if (status !== 404) console.error("[uploads] B2 read failed", name, (e as Error).name);
    return null;
  }
}

/** The upload name inside a stored image URL, or null for external (https) URLs and anything else. */
export function uploadNameFromUrl(url: string | null | undefined) {
  if (!url?.startsWith(URL_PREFIX)) return null;
  const name = url.slice(URL_PREFIX.length);
  return UPLOAD_NAME.test(name) ? name : null;
}

/** Permanently delete an uploaded photo from B2 (every stored version, not just a "hide" marker). */
export async function deleteImage(name: string) {
  if (!UPLOAD_NAME.test(name)) return;
  forget(name);
  const s = getB2();
  if (!s) throw new Error("Photo storage is not configured");
  const key = KEY_PREFIX + name;
  // B2 buckets keep old versions by default; a plain delete would only hide the file.
  const listed = await s.client.send(new ListObjectVersionsCommand({ Bucket: s.bucket, Prefix: key }));
  const versions = [...(listed.Versions ?? []), ...(listed.DeleteMarkers ?? [])].filter((v) => v.Key === key && v.VersionId);
  for (const v of versions) {
    await s.client.send(new DeleteObjectCommand({ Bucket: s.bucket, Key: key, VersionId: v.VersionId }));
  }
}

/**
 * Delete a photo that a place no longer uses, unless another place still shows the same image.
 * Never throws: a storage error must not fail the owner's save or delete (it is logged instead).
 */
export async function deleteImageIfUnused(url: string | null | undefined) {
  const name = uploadNameFromUrl(url);
  if (!name) return false;
  try {
    const stillUsed = await prisma.place.count({ where: { imageUrl: URL_PREFIX + name } });
    if (stillUsed > 0) return false;
    await deleteImage(name);
    return true;
  } catch (e) {
    console.error("[uploads] could not delete photo", name, (e as Error).message);
    return false;
  }
}
