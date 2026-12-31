/**
 * Promotes an account through the app's own pg driver, so the Neon SQL editor
 * is not needed:  bun run make-admin <username>
 *
 * The account must already exist: register on the site first. Sign out and back
 * in afterwards, because the admin flag is read when the session is created.
 */
import { Client } from "pg";

const username = process.argv[2];
if (!username) {
  console.error("Usage: bun run make-admin <username>");
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const client = new Client({ connectionString: url });
await client.connect();
try {
  const promoted = await client.query(
    "UPDATE users SET is_admin = TRUE WHERE username = $1 RETURNING username",
    [username],
  );

  if (promoted.rowCount === 0) {
    const similar = await client.query(
      "SELECT username FROM users WHERE username ILIKE $1 ORDER BY username",
      [username],
    );
    console.error(`No account named "${username}". Register it on the site first.`);
    if (similar.rowCount) {
      console.error(`Usernames are matched exactly. Did you mean: ${similar.rows.map((row) => row.username).join(", ")}?`);
    }
    process.exitCode = 1;
  } else {
    const name = promoted.rows[0].username as string;
    console.log(`${name} is now an administrator.`);
    console.log("Sign out and back in so the admin flag is picked up.");
  }
} finally {
  await client.end();
}
