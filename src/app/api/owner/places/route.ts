import { prisma } from "@/lib/prisma";
import { handle, ok, ownerOrThrow, parseBody } from "@/lib/api";
import { DEFAULT_SCHEDULE, placeSchema } from "@/lib/place-schema";
import { slugify } from "@/lib/utils";

export function POST(req: Request) {
  return handle(async () => {
    await ownerOrThrow();
    const d = await parseBody(req, placeSchema);
    let slug = slugify(d.name) || "place";
    if (await prisma.place.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    const place = await prisma.place.create({
      data: {
        name: d.name,
        slug,
        category: d.category,
        description: d.description,
        address: d.address || null,
        imageUrl: d.imageUrl || null,
        prepNotes: d.prepNotes || null,
        pricePaise: Math.round(d.priceRupees * 100),
        slotMinutes: d.slotMinutes,
        capacity: d.capacity,
        advanceDays: d.advanceDays,
        isActive: d.isActive,
        schedules: { create: DEFAULT_SCHEDULE },
      },
    });
    return ok({ id: place.id }, 201);
  });
}
