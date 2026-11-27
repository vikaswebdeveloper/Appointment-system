import { execSync } from "node:child_process";
import { testDbUrl } from "./db-url";

const SCHEMA = "slotly_test";

function run(cmd: string, input?: string) {
  execSync(cmd, { cwd: process.cwd(), env: { ...process.env, DATABASE_URL: testDbUrl(SCHEMA) }, stdio: "pipe", input });
}
const dropSchema = () => run("npx prisma db execute --stdin --schema prisma/schema.prisma", `DROP SCHEMA IF EXISTS "${SCHEMA}" CASCADE;`);

/** Fresh PostgreSQL schema for the integration suite, built from the real migrations. */
export default function setup() {
  dropSchema();
  run("npx prisma migrate deploy");
  return () => dropSchema();
}
