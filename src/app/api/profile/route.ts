import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { fail, handle, limitOrThrow, ok, parseBody, userOrThrow } from "@/lib/api";
import { LIMITS } from "@/lib/security";
import { nameField, passwordField, phoneField } from "@/lib/validation";

const schema = z.object({
  name: nameField,
  phone: phoneField.optional(),
  currentPassword: z.string().max(200).optional(),
  newPassword: passwordField.optional().or(z.literal("")),
});

export function PATCH(req: Request) {
  return handle(async () => {
    const u = await userOrThrow();
    limitOrThrow(`profile:${u.id}`, LIMITS.profile);
    const data = await parseBody(req, schema);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    let passwordHash: string | undefined;
    if (data.newPassword) {
      if (user.passwordHash && !(await bcrypt.compare(data.currentPassword || "", user.passwordHash))) {
        return fail("Current password is incorrect");
      }
      passwordHash = await bcrypt.hash(data.newPassword, 12);
    }
    await prisma.user.update({
      where: { id: u.id },
      data: {
        name: data.name,
        phone: data.phone || null,
        // Changing the password signs out other sessions.
        ...(passwordHash && { passwordHash, sessionVersion: { increment: 1 } }),
      },
    });
    return ok({ passwordChanged: Boolean(passwordHash) });
  });
}
