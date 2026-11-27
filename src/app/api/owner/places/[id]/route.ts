import { prisma } from "@/lib/prisma";
import { fail, handle, ok, ownerOrThrow, parseBody } from "@/lib/api";
import { placeSchema } from "@/lib/place-schema";
import { publishPlace } from "@/lib/live";
import { deleteImageIfUnused } from "@/lib/uploads";

type Ctx = { params: Promise<{ id: string }> };

export function PATCH(req: Request, { params }: Ctx) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    const d = await parseBody(req, placeSchema);
    const before = await prisma.place.findUnique({ where: { id }, select: { imageUrl: true } });
    if (!before) return fail("Not found", 404);
    const imageUrl = d.imageUrl || null;
    await prisma.place.update({
      where: { id },
      data: {
        name: d.name,
        category: d.category,
        description: d.description,
        address: d.address || null,
        imageUrl,
        prepNotes: d.prepNotes || null,
        pricePaise: Math.round(d.priceRupees * 100),
        slotMinutes: d.slotMinutes,
        capacity: d.capacity,
        advanceDays: d.advanceDays,
        isActive: d.isActive,
      },
    });
    // The photo was replaced or removed: delete the old file from storage.
    if (before.imageUrl !== imageUrl) await deleteImageIfUnused(before.imageUrl);
    publishPlace(id, [], "place-updated");
    return ok();
  });
}

export function DELETE(_req: Request, { params }: Ctx) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    const count = await prisma.booking.count({ where: { placeId: id } });
    if (count > 0) {
      // Keep history intact: deactivate instead of deleting.
      await prisma.place.update({ where: { id }, data: { isActive: false } });
      return fail("This place has bookings, so it was deactivated instead of deleted.", 409);
    }
    const place = await prisma.place.findUnique({ where: { id }, select: { imageUrl: true } });
    if (!place) return fail("Not found", 404);
    await prisma.place.delete({ where: { id } });
    // The place is gone, so its photo is deleted from storage too.
    await deleteImageIfUnused(place.imageUrl);
    publishPlace(id, [], "place-updated");
    return ok();
  });
}
