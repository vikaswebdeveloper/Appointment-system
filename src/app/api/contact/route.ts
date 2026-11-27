import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handle, ipOf, limitOrThrow, ok, parseBody } from "@/lib/api";
import { LIMITS } from "@/lib/security";
import { publish } from "@/lib/live";
import { emailField, nameField } from "@/lib/validation";

const schema = z.object({
  name: nameField,
  email: emailField,
  subject: z.string().trim().min(3, "Subject is too short").max(150),
  message: z.string().trim().min(10, "Message is too short").max(3000),
  // Honeypot: hidden from people, bots tend to fill it.
  website: z.string().max(200).optional(),
});

export function POST(req: Request) {
  return handle(async () => {
    limitOrThrow(`contact:${ipOf(req)}`, LIMITS.contact);
    const { website, ...data } = await parseBody(req, schema);
    if (website) return ok({ ok: true }, 201); // pretend success for bots
    await prisma.contactMessage.create({ data });
    publish({ scope: "owner", kind: "message" });
    return ok({ ok: true }, 201);
  });
}
