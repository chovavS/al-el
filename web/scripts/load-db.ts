/**
 * Loads db/schema.sql and db/seed.sql through the app's own pg driver, so no
 * psql client is needed:  bun run db:load
 *
 * This REPLACES the data: schema.sql drops and recreates every table.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const client = new Client({ connectionString: url });

await client.connect();
try {
  await client.query(readFileSync(join(root, "db/schema.sql"), "utf8"));
  console.log("schema loaded");
  await client.query(readFileSync(join(root, "db/seed.sql"), "utf8"));
  console.log("seed loaded");

  const drivers = await client.query("SELECT count(*)::int AS count FROM drivers");
  const races = await client.query("SELECT count(*)::int AS count FROM races");
  console.log(`drivers: ${drivers.rows[0].count}, races: ${races.rows[0].count}`);
} finally {
  await client.end();
}
