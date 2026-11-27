import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DeleteObjectCommand, GetObjectCommand, ListObjectVersionsCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { setSessionUser } from "../helpers/integration-setup";
import { ctx, futureSlots, jsonRequest, makePlace, makeUser, resetDb } from "../helpers/factories";
import { prisma } from "@/lib/prisma";
import { createHoldAndOrder } from "@/lib/booking";
import * as uploads from "@/lib/uploads";
import * as ownerUploads from "@/app/api/owner/uploads/route";
import * as ownerPlace from "@/app/api/owner/places/[id]/route";
import * as serve from "@/app/api/uploads/[name]/route";

/** In-memory stand-in for a B2 bucket that keeps every version, like B2 does by default. */
function fakeBucket() {
  const versions: { Key: string; VersionId: string; Body: Uint8Array; ContentType?: string }[] = [];
  let n = 0;
  const client = {
    async send(cmd: unknown) {
      if (cmd instanceof PutObjectCommand) {
        const i = cmd.input;
        versions.push({ Key: i.Key!, VersionId: `v${++n}`, Body: i.Body as Uint8Array, ContentType: i.ContentType });
        return {};
      }
      if (cmd instanceof GetObjectCommand) {
        const v = versions.filter((x) => x.Key === cmd.input.Key).at(-1);
        if (!v) throw Object.assign(new Error("NoSuchKey"), { name: "NoSuchKey", $metadata: { httpStatusCode: 404 } });
        return { Body: { transformToByteArray: async () => v.Body } };
      }
      if (cmd instanceof ListObjectVersionsCommand) {
        return { Versions: versions.filter((x) => x.Key.startsWith(cmd.input.Prefix!)).map(({ Key, VersionId }) => ({ Key, VersionId })) };
      }
      if (cmd instanceof DeleteObjectCommand) {
        const i = versions.findIndex((x) => x.Key === cmd.input.Key && x.VersionId === cmd.input.VersionId);
        if (i >= 0) versions.splice(i, 1);
        return {};
      }
      throw new Error("unexpected command");
    },
  };
  return { client, versions };
}

const png = () => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Array(32).fill(7)]);
const placeBody = (imageUrl: string | null) => ({
  name: "Court 1",
  category: "Sports Ground",
  description: "Indoor badminton court",
  priceRupees: 300,
  slotMinutes: 60,
  capacity: 1,
  advanceDays: 30,
  isActive: true,
  ...(imageUrl ? { imageUrl } : {}),
});
const del = (id: string) => ownerPlace.DELETE(jsonRequest(`/api/owner/places/${id}`, undefined, { method: "DELETE" }), ctx(id));
const patch = (id: string, imageUrl: string | null) =>
  ownerPlace.PATCH(jsonRequest(`/api/owner/places/${id}`, placeBody(imageUrl), { method: "PATCH" }), ctx(id));

let bucket: ReturnType<typeof fakeBucket>;
beforeEach(async () => {
  await resetDb();
  bucket = fakeBucket();
  uploads.__setB2({ client: bucket.client as never, bucket: "slotly-test" });
  const owner = await makeUser("OWNER");
  setSessionUser({ id: owner.id, name: owner.name, email: owner.email, role: "OWNER" });
});
afterEach(() => uploads.__setB2(undefined));

async function placeWithPhoto() {
  const { url } = await uploads.saveImage(png());
  const place = await makePlace();
  await prisma.place.update({ where: { id: place.id }, data: { imageUrl: url } });
  return { place, url, key: `places/${url.split("/").pop()}` };
}

describe("place photos on Backblaze B2", () => {
  it("upload endpoint stores the photo in the bucket and it is served back", async () => {
    const fd = new FormData();
    fd.append("file", new Blob([png()], { type: "image/png" }), "a.png");
    const res = await ownerUploads.POST(new Request("http://localhost:3000/api/owner/uploads", { method: "POST", body: fd, headers: { origin: "http://localhost:3000" } }));
    expect(res.status).toBe(201);
    const { url, name } = await res.json();
    expect(url).toBe(`/api/uploads/${name}`);
    expect(bucket.versions).toMatchObject([{ Key: `places/${name}`, ContentType: "image/png" }]);
    const got = await serve.GET(new Request(`http://localhost:3000${url}`), { params: Promise.resolve({ name }) });
    expect(got.status).toBe(200);
    expect(got.headers.get("content-type")).toBe("image/png");
  });

  it("deleting a place deletes its photo, including every stored version", async () => {
    const { place, key } = await placeWithPhoto();
    // simulate an older version of the same object kept by the bucket
    bucket.versions.push({ Key: key, VersionId: "old", Body: png() });
    const name = key.slice("places/".length);
    expect(await uploads.readImage(name)).not.toBeNull(); // served once, so now cached in memory
    expect((await del(place.id)).status).toBe(200);
    expect(await prisma.place.count()).toBe(0);
    expect(bucket.versions.filter((v) => v.Key === key)).toHaveLength(0);
    expect(uploads.cachedImage(name)).toBeUndefined(); // a deleted photo is not served from the cache either
    expect(await uploads.readImage(name)).toBeNull();
  });

  it("replacing or removing the photo deletes the old one", async () => {
    const { place, url, key } = await placeWithPhoto();
    const { url: newUrl } = await uploads.saveImage(png());
    expect((await patch(place.id, newUrl)).status).toBe(200);
    expect(bucket.versions.some((v) => v.Key === key)).toBe(false);
    expect(bucket.versions).toHaveLength(1);

    expect((await patch(place.id, null)).status).toBe(200);
    expect(bucket.versions).toHaveLength(0);
    expect(url).not.toBe(newUrl);
  });

  it("saving without changing the photo keeps it", async () => {
    const { place, url } = await placeWithPhoto();
    expect((await patch(place.id, url)).status).toBe(200);
    expect(bucket.versions).toHaveLength(1);
  });

  it("keeps a photo that another place still uses", async () => {
    const { place, url } = await placeWithPhoto();
    const other = await makePlace();
    await prisma.place.update({ where: { id: other.id }, data: { imageUrl: url } });
    expect((await del(place.id)).status).toBe(200);
    expect(bucket.versions).toHaveLength(1);
  });

  it("a place with bookings is only deactivated, so its photo stays", async () => {
    const { place } = await placeWithPhoto();
    const customer = await makeUser("CUSTOMER");
    const full = await prisma.place.findUniqueOrThrow({ where: { id: place.id }, include: { schedules: true, blockedDates: true } });
    await createHoldAndOrder(place.id, futureSlots(full, 3, 1), customer.id);
    expect((await del(place.id)).status).toBe(409);
    expect(bucket.versions).toHaveLength(1);
  });

  it("external photo URLs are never touched, and storage errors do not fail the delete", async () => {
    const place = await makePlace();
    await prisma.place.update({ where: { id: place.id }, data: { imageUrl: "https://images.example.com/court.jpg" } });
    expect((await del(place.id)).status).toBe(200);

    const { place: p2 } = await placeWithPhoto();
    uploads.__setB2({ client: { send: async () => { throw new Error("B2 down"); } } as never, bucket: "x" });
    expect((await del(p2.id)).status).toBe(200);
  });
});

describe("without B2 configured", () => {
  it("uploads are refused with a clear error and nothing is served", async () => {
    uploads.__setB2(null);
    await expect(uploads.saveImage(png())).rejects.toThrow("Photo storage is not configured");
    expect(await uploads.readImage("a".repeat(32) + ".png")).toBeNull();
  });
});
