import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.OWNER_EMAIL?.toLowerCase().trim();
  const password = process.env.OWNER_PASSWORD;
  const name = process.env.OWNER_NAME || "Owner";
  if (!email || !password) throw new Error("Set OWNER_EMAIL and OWNER_PASSWORD in .env");
  // The owner account controls refunds and customer data, so it needs a strong, non-default password.
  const weak =
    password.length < 12 ||
    new TextEncoder().encode(password).length > 72 ||
    !/[a-z]/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/\d/.test(password) ||
    ["changeme@123", "password1234", "admin@123456"].includes(password.toLowerCase());
  if (weak) {
    throw new Error("OWNER_PASSWORD is too weak: use 12+ characters with upper and lower case letters and a number (not the example value).");
  }
  if (email.endsWith("@example.com")) throw new Error("Set OWNER_EMAIL to a real address you control (not @example.com).");

  const user = await prisma.user.upsert({
    where: { email },
    update: { role: "OWNER", name, passwordHash: await bcrypt.hash(password, 12) },
    create: { email, name, role: "OWNER", passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log(`✔ Owner account ready: ${user.email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
