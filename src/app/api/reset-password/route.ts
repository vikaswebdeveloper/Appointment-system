import crypto from "crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { fail, handle, ipOf, limitOrThrow, ok, parseBody } from "@/lib/api";
import { LIMITS } from "@/lib/security";
import { passwordField } from "@/lib/validation";

const schema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/, "This reset link is invalid or has expired"),
  password: passwordField,
});

export function POST(req: Request) {
  return handle(async () => {
    limitOrThrow(`reset:${ipOf(req)}`, LIMITS.resetPassword);
    const { token, password } = await parseBody(req, schema);
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const row = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!row || row.usedAt || row.expiresAt < new Date()) return fail("This reset link is invalid or has expired");
    // Claim the token atomically so it can't be used twice in parallel.
    const claimed = await prisma.passwordResetToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
    if (claimed.count === 0) return fail("This reset link is invalid or has expired");
    await prisma.$transaction([
      // New password + sign out every existing session.
      prisma.user.update({ where: { id: row.userId }, data: { passwordHash: await bcrypt.hash(password, 12), sessionVersion: { increment: 1 } } }),
      prisma.passwordResetToken.deleteMany({ where: { userId: row.userId, id: { not: row.id } } }),
    ]);
    return ok();
  });
}
