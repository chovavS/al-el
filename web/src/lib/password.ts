import { pbkdf2Sync, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * PBKDF2-HMAC-SHA256, stored as `pbkdf2_sha256$iterations$salt$key`.
 *
 * The format is identical to the Java version's `PasswordHasher`, so accounts
 * copied from the old MySQL database keep their passwords.
 */
const PREFIX = "pbkdf2_sha256";
/** Current work factor. Older hashes keep working: their count is stored in them. */
export const PASSWORD_ITERATIONS = 600_000;
const ITERATIONS = PASSWORD_ITERATIONS;
const SALT_BYTES = 16;
const KEY_BYTES = 32;

/** True when a stored hash was made with fewer iterations than the current rule. */
export function hashNeedsUpgrade(storedHash: string | null): boolean {
  if (!storedHash) {
    return false;
  }
  const parts = storedHash.split("$");
  if (parts.length !== 4 || parts[0] !== PREFIX) {
    return false;
  }
  const iterations = Number(parts[1]);
  return Number.isInteger(iterations) && iterations > 0 && iterations < ITERATIONS;
}

export function hashPassword(rawPassword: string): string {
  const salt = randomBytes(SALT_BYTES);
  const key = pbkdf2Sync(rawPassword, salt, ITERATIONS, KEY_BYTES, "sha256");
  return [PREFIX, ITERATIONS, salt.toString("base64"), key.toString("base64")].join("$");
}

/** A malformed or empty stored hash is a mismatch, never an exception. */
export function verifyPassword(rawPassword: string, storedHash: string | null): boolean {
  if (!rawPassword || !storedHash) {
    return false;
  }
  const parts = storedHash.split("$");
  if (parts.length !== 4 || parts[0] !== PREFIX) {
    return false;
  }
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations <= 0) {
    return false;
  }
  let expected: Buffer;
  let salt: Buffer;
  try {
    salt = Buffer.from(parts[2], "base64");
    expected = Buffer.from(parts[3], "base64");
  } catch {
    return false;
  }
  if (salt.length === 0 || expected.length === 0) {
    return false;
  }
  const actual = pbkdf2Sync(rawPassword, salt, iterations, expected.length, "sha256");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
