import { prisma } from "@/lib/prisma";
import { fail, handle, ok, ownerOrThrow, parseBody } from "@/lib/api";
import { blockedSchema } from "@/lib/place-schema";
import { publish } from "@/lib/live";

type Ctx = { params: Promise<{ id: string }> };

export function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    const { date, reason } = await parseBody(req, blockedSchema);
    const exists = await prisma.blockedDate.findUnique({ where: { placeId_date: { placeId: id, date } } });
    if (exists) return fail("This date is already blocked");
    const row = await prisma.blockedDate.create({ data: { placeId: id, date, reason: reason || null } });
    publish({ scope: "place", placeId: id, dates: [date], kind: "place-updated" });
    return ok(row, 201);
  });
}

export function DELETE(req: Request, { params }: Ctx) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    const date = new URL(req.url).searchParams.get("date") || "";
    await prisma.blockedDate.deleteMany({ where: { placeId: id, date } });
    publish({ scope: "place", placeId: id, dates: date ? [date] : [], kind: "place-updated" });
    return ok();
  });
}
