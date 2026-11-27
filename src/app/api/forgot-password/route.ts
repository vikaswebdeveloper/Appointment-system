import crypto from "crypto";
import { addMinutes } from "date-fns";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handle, ipOf, limitOrThrow, ok, parseBody } from "@/lib/api";
import { sendMail } from "@/lib/mail";
import { passwordResetEmail } from "@/lib/email-templates";
import { siteConfig } from "@/lib/config";
import { LIMITS, rateLimit } from "@/lib/security";
import { emailField } from "@/lib/validation";

const schema = z.object({ email: emailField });
const RESET_MINUTES = 30;

export function POST(req: Request) {
  return handle(async () => {
    limitOrThrow(`forgot:ip:${ipOf(req)}`, LIMITS.forgotPerIp);
    const { email } = await parseBody(req, schema);
    // Per-email limit is silent so the response never reveals whether the account exists.
    const perEmail = rateLimit(`forgot:email:${email}`, LIMITS.forgotPerEmail.limit, LIMITS.forgotPerEmail.windowMs);
    const user = perEmail.ok ? await prisma.user.findUnique({ where: { email } }) : null;
    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      await prisma.$transaction([
        // Only the newest link works.
        prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } }),
        prisma.passwordResetToken.create({
          data: {
            userId: user.id,
            tokenHash: crypto.createHash("sha256").update(token).digest("hex"),
            expiresAt: addMinutes(new Date(), RESET_MINUTES),
          },
        }),
      ]);
      const link = `${siteConfig.url}/reset-password?token=${token}`;
      await sendMail(user.email, passwordResetEmail({ name: user.name, link, minutes: RESET_MINUTES }));
    }
    return ok();
  });
}
