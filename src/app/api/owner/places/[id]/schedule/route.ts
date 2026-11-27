import { prisma } from "@/lib/prisma";
import { handle, ok, ownerOrThrow, parseBody } from "@/lib/api";
import { scheduleSchema } from "@/lib/place-schema";
import { publishPlace } from "@/lib/live";

export function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    const { days } = await parseBody(req, scheduleSchema);
    await prisma.$transaction(
      days.map((d) =>
        prisma.weeklySchedule.upsert({
          where: { placeId_weekday: { placeId: id, weekday: d.weekday } },
          update: { isOff: d.isOff, openTime: d.openTime, closeTime: d.closeTime },
          create: { placeId: id, ...d },
        }),
      ),
    );
    publishPlace(id, [], "place-updated");
    return ok();
  });
}
