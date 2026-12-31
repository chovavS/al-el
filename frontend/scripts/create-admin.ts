/**
 * Creates an administrator account, or resets the password of an existing one:
 *   bun run create-admin <username> <email> <password>
 *
 * It uses the same pg driver and the same DATABASE_URL as the app, so the Neon
 * SQL editor is not needed. The password is hashed here, never stored as text.
 */
import { Client } from "pg";
import { hashPassword } from "../src/backend/password";
import { requireEmail, requirePassword, requireUsername } from "../src/backend/validation";

const [usernameArg, emailArg, passwordArg] = process.argv.slice(2);
if (!usernameArg || !emailArg || !passwordArg) {
  console.error("Usage: bun run create-admin <username> <email> <password>");
  process.exit(1);
}

let username: string;
let email: string;
let password: string;
try {
  username = requireUsername(usernameArg);
  email = requireEmail(emailArg);
  password = requirePassword(passwordArg);
} catch (cause) {
  console.error(cause instanceof Error ? cause.message : String(cause));
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set.");
  process.exit(1);
}

const passwordHash = hashPassword(password);
const client = new Client({ connectionString: url });
await client.connect();
try {
  const existing = await client.query<{ user_id: number }>(
    "SELECT user_id FROM users WHERE lower(username) = lower($1)",
    [username],
  );

  if (existing.rowCount && existing.rows[0]) {
    await client.query(
      "UPDATE users SET email = $2, password_hash = $3, is_admin = TRUE WHERE user_id = $1",
      [existing.rows[0].user_id, email, passwordHash],
    );
    console.log(`"${username}" already existed: password reset and administrator set.`);
  } else {
    const created = await client.query<{ username: string }>(
      `INSERT INTO users (username, email, password_hash, is_admin)
       VALUES ($1, $2, $3, TRUE)
       RETURNING username`,
      [username, email, passwordHash],
    );
    console.log(`"${created.rows[0].username}" created as an administrator.`);
  }
  console.log("Sign in on the site with this username and password.");
} catch (cause) {
  const code = typeof cause === "object" && cause !== null ? (cause as { code?: string }).code : undefined;
  if (code === "23505") {
    console.error(`The e-mail ${email} is already used by another account. Choose another one.`);
  } else {
    console.error(cause instanceof Error ? cause.message : String(cause));
  }
  process.exitCode = 1;
} finally {
  await client.end();
}
