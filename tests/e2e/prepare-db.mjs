// Fresh e2e database before the e2e server starts: migrations + owner + demo data.
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const db = path.resolve("prisma/e2e.db");
for (const f of [db, `${db}-journal`]) if (fs.existsSync(f)) fs.rmSync(f);
for (const cmd of ["npx prisma migrate deploy", "npx tsx prisma/seed.ts", "npx tsx prisma/seed-demo.ts"]) {
  execSync(cmd, { stdio: "inherit", env: process.env });
}
