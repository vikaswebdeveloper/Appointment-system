import fs from "node:fs";
import path from "node:path";

/** The PostgreSQL URL from the environment or `.env` (the tests never read `.env` through Prisma). */
function baseDatabaseUrl() {
  if (process.env.DATABASE_URL?.startsWith("postgres")) return process.env.DATABASE_URL;
  const file = path.resolve(process.cwd(), ".env");
  const text = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  const m = text.match(/^DATABASE_URL=(.*)$/m);
  const v = m ? m[1].replace(/\s+#.*$/, "").trim().replace(/^"|"$/g, "") : "";
  if (!v.startsWith("postgres")) throw new Error("Tests need a PostgreSQL DATABASE_URL in .env (they use their own schema inside it).");
  return v;
}

/**
 * URL of a throwaway schema (never `public`) inside the same PostgreSQL database.
 * The pooled host is swapped for the direct one because migrations do not work through the pooler.
 */
export function testDbUrl(schema: "slotly_test" | "slotly_e2e") {
  const u = new URL(baseDatabaseUrl().replace("-pooler", ""));
  u.searchParams.set("schema", schema);
  return u.toString();
}
