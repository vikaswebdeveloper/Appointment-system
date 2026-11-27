import { prisma } from "@/lib/prisma";
import { handle, ok, ownerOrThrow } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export function PATCH(_req: Request, { params }: Ctx) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    await prisma.contactMessage.update({ where: { id }, data: { isRead: true } });
    return ok();
  });
}

export function DELETE(_req: Request, { params }: Ctx) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    await prisma.contactMessage.delete({ where: { id } });
    return ok();
  });
}
