import type { SqlRunner } from "../sql";
import { hashNeedsUpgrade, hashPassword, verifyPassword } from "../password";
import { requireEmail, requirePassword, requireUsername, ValidationError } from "../validation";
import type { LeaderboardEntry, Profile, SessionUser, UserSummary } from "../types";

interface CredentialRow {
  user_id: number;
  username: string;
  password_hash: string;
  is_admin: boolean;
}

export async function registerUser(
  database: SqlRunner,
  rawUsername: unknown,
  rawEmail: unknown,
  rawPassword: unknown,
): Promise<SessionUser> {
  const username = requireUsername(rawUsername);
  const email = requireEmail(rawEmail);
  const password = requirePassword(rawPassword);

  if (await usernameExists(database, username)) {
    throw new ValidationError("This username is already taken.");
  }
  if (await emailExists(database, email)) {
    throw new ValidationError("This e-mail is already registered.");
  }

  const rows = await database.query<{ user_id: number; username: string; is_admin: boolean }>(
    `INSERT INTO users (username, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING user_id, username, is_admin`,
    [username, email, hashPassword(password)],
  );
  const created = rows[0];
  return { userId: created.user_id, username: created.username, isAdmin: created.is_admin };
}

export async function loginUser(
  database: SqlRunner,
  rawUsername: unknown,
  rawPassword: unknown,
): Promise<SessionUser> {
  const username = typeof rawUsername === "string" ? rawUsername.trim() : "";
  const password = typeof rawPassword === "string" ? rawPassword : "";
  if (username.length === 0 || password.length === 0) {
    throw new ValidationError("Wrong username or password.");
  }

  // Usernames are compared without regard to case, so "Alice" signs in as "alice".
  const rows = await database.query<CredentialRow>(
    "SELECT user_id, username, password_hash, is_admin FROM users WHERE lower(username) = lower($1)",
    [username],
  );
  const credential = rows[0];
  if (!credential || !verifyPassword(password, credential.password_hash)) {
    throw new ValidationError("Wrong username or password.");
  }
  if (hashNeedsUpgrade(credential.password_hash)) {
    await database.query("UPDATE users SET password_hash = $2 WHERE user_id = $1", [
      credential.user_id,
      hashPassword(password),
    ]);
  }
  return {
    userId: credential.user_id,
    username: credential.username,
    isAdmin: credential.is_admin,
  };
}

async function usernameExists(database: SqlRunner, username: string): Promise<boolean> {
  const rows = await database.query("SELECT 1 FROM users WHERE lower(username) = lower($1)", [username]);
  return rows.length > 0;
}

async function emailExists(database: SqlRunner, email: string): Promise<boolean> {
  const rows = await database.query("SELECT 1 FROM users WHERE email = $1", [email]);
  return rows.length > 0;
}

export async function findProfile(database: SqlRunner, userId: number): Promise<Profile | null> {
  const rows = await database.query<{
    user_id: number;
    username: string;
    total_points: number;
    is_admin: boolean;
  }>("SELECT user_id, username, total_points, is_admin FROM users WHERE user_id = $1", [userId]);
  const row = rows[0];
  if (!row) {
    return null;
  }
  return {
    userId: row.user_id,
    username: row.username,
    totalPoints: row.total_points,
    isAdmin: row.is_admin,
  };
}

/**
 * The Top-N table. The rank comes from the ordered result, so two views of the
 * same data can never disagree about who is first.
 */
export async function topPlayers(database: SqlRunner, limit: number): Promise<LeaderboardEntry[]> {
  const rows = await database.query<{ username: string; total_points: number }>(
    `SELECT username, total_points
       FROM users
      ORDER BY total_points DESC, username ASC
      LIMIT $1`,
    [limit],
  );
  return rows.map((row, index) => ({
    rank: index + 1,
    username: row.username,
    totalPoints: row.total_points,
  }));
}

/** Every account, highest score first. Used by the players page and the admin list. */
export async function listUsers(database: SqlRunner): Promise<UserSummary[]> {
  const rows = await database.query<{
    user_id: number;
    username: string;
    email: string;
    total_points: number;
    is_admin: boolean;
    created_at: Date;
  }>(
    `SELECT user_id, username, email, total_points, is_admin, created_at
       FROM users
      ORDER BY total_points DESC, username ASC`,
  );
  return rows.map((row) => ({
    userId: row.user_id,
    username: row.username,
    email: row.email,
    totalPoints: row.total_points,
    isAdmin: row.is_admin,
    createdAt: row.created_at,
  }));
}

/** An admin correction of one player's total. */
export async function setUserPoints(database: SqlRunner, userId: number, points: number): Promise<void> {
  const rows = await database.query("UPDATE users SET total_points = $2 WHERE user_id = $1 RETURNING user_id", [
    userId,
    points,
  ]);
  if (rows.length === 0) {
    throw new ValidationError("That user no longer exists.");
  }
}

/** An admin change of one player's role. The session picks it up at next sign-in. */
export async function setUserAdmin(database: SqlRunner, userId: number, isAdmin: boolean): Promise<void> {
  const rows = await database.query(
    "UPDATE users SET is_admin = $2 WHERE user_id = $1 RETURNING user_id",
    [userId, isAdmin],
  );
  if (rows.length === 0) {
    throw new ValidationError("That user no longer exists.");
  }
}

export async function countUsers(database: SqlRunner): Promise<number> {
  const rows = await database.query<{ count: number }>("SELECT count(*)::int AS count FROM users");
  return rows[0].count;
}
