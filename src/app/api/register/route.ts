import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { fail, handle, ipOf, limitOrThrow, ok, parseBody } from "@/lib/api";
import { LIMITS } from "@/lib/security";
import { emailField, nameField, passwordField, phoneField } from "@/lib/validation";

const schema = z.object({
  name: nameField,
  email: emailField,
  phone: phoneField.optional(),
  password: passwordField,
});

export function POST(req: Request) {
  return handle(async () => {
    limitOrThrow(`register:${ipOf(req)}`, LIMITS.register);
    const data = await parseBody(req, schema);
    const exists = await prisma.user.findUnique({ where: { email: data.email } });
    if (exists) return fail("An account with this email already exists", 409);
    await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        passwordHash: await bcrypt.hash(data.password, 12),
        role: "CUSTOMER",
      },
    });
    return ok({ ok: true }, 201);
  });
}
