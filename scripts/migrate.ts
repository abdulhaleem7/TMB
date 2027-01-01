import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";

// Applies prisma/migrations to local SQLite or Turso, recording them in the same
// table the Prisma CLI uses so both tools agree on what has been applied.

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");
  const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });

  await client.execute(`CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
    "id" TEXT PRIMARY KEY NOT NULL,
    "checksum" TEXT NOT NULL,
    "finished_at" DATETIME,
    "migration_name" TEXT NOT NULL,
    "logs" TEXT,
    "rolled_back_at" DATETIME,
    "started_at" DATETIME NOT NULL DEFAULT current_timestamp,
    "applied_steps_count" INTEGER UNSIGNED NOT NULL DEFAULT 0
  )`);
  const { rows } = await client.execute(
    `SELECT "migration_name" FROM "_prisma_migrations" WHERE "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL`,
  );
  const applied = new Set(rows.map((row) => String(row.migration_name)));

  const root = path.join(process.cwd(), "prisma", "migrations");
  const pending = readdirSync(root)
    .filter((name) => existsSync(path.join(root, name, "migration.sql")) && !applied.has(name))
    .sort();

  for (const name of pending) {
    const sql = readFileSync(path.join(root, name, "migration.sql"), "utf8");
    const checksum = createHash("sha256").update(sql).digest("hex");
    const now = Date.now();
    // The bookkeeping insert joins the same script, so a failed migration records nothing.
    // Foreign keys are off meanwhile: rebuilding a table drops the old copy, which would
    // otherwise cascade into its children. The PRAGMA has no effect inside a transaction.
    await client.executeMultiple(`PRAGMA foreign_keys=OFF;
BEGIN;
${sql}
;INSERT INTO "_prisma_migrations" ("id","checksum","finished_at","migration_name","started_at","applied_steps_count")
VALUES ('${randomUUID()}','${checksum}',${now},'${name.replaceAll("'", "''")}',${now},1);
COMMIT;
PRAGMA foreign_keys=ON;`);
    console.log(`Applied ${name}`);
  }
  console.log(pending.length ? "Database is up to date." : "Nothing to apply. Database is up to date.");
  client.close();
}

main().catch((error) => {
  console.error("Migration failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
