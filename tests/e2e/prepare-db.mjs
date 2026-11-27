// Fresh e2e schema before the e2e server starts: migrations + owner + demo data.
// DATABASE_URL (a dedicated "slotly_e2e" schema, never "public") comes from E2E_ENV in playwright.config.ts.
import { execSync } from "node:child_process";

if (!/schema=slotly_e2e(&|$)/.test(process.env.DATABASE_URL ?? "")) throw new Error("Refusing to run: DATABASE_URL is not the slotly_e2e schema.");
execSync("npx prisma db execute --stdin --schema prisma/schema.prisma", { stdio: ["pipe", "inherit", "inherit"], env: process.env, input: 'DROP SCHEMA IF EXISTS "slotly_e2e" CASCADE;' });
for (const cmd of ["npx prisma migrate deploy", "npx tsx prisma/seed.ts", "npx tsx prisma/seed-demo.ts"]) {
  execSync(cmd, { stdio: "inherit", env: process.env });
}
