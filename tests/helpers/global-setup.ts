import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

/** Fresh SQLite database for the integration suite, built from the real migrations. */
export default function setup() {
  const db = path.resolve(process.cwd(), "prisma/test.db");
  for (const f of [db, `${db}-journal`]) if (fs.existsSync(f)) fs.rmSync(f);
  execSync("npx prisma migrate deploy", {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
    stdio: "pipe",
  });
  return () => {
    for (const f of [db, `${db}-journal`]) if (fs.existsSync(f)) fs.rmSync(f);
  };
}
