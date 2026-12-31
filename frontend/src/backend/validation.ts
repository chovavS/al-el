/**
 * Server-side validation. Client-side hints are a convenience; every rule is
 * enforced here, because this is where it actually counts.
 */
import { ConfigurationError } from "./errors";

/** A rule was broken; `message` is safe to show to the visitor. */
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,50}$/;
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 100;

export function requireText(value: unknown, field: string, minLength: number, maxLength: number): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length === 0) {
    throw new ValidationError(`${field} is required.`);
  }
  if (text.length < minLength) {
    throw new ValidationError(`${field} must be at least ${minLength} characters long.`);
  }
  if (text.length > maxLength) {
    throw new ValidationError(`${field} must be at most ${maxLength} characters long.`);
  }
  return text;
}

export function requireUsername(value: unknown): string {
  const username = requireText(value, "Username", 3, 50);
  if (!USERNAME_PATTERN.test(username)) {
    throw new ValidationError("Use 3-50 letters, digits or underscores for the username.");
  }
  return username;
}

export function requireEmail(value: unknown): string {
  const email = requireText(value, "E-mail", 5, 120);
  if (!EMAIL_PATTERN.test(email)) {
    throw new ValidationError("Enter a valid e-mail address.");
  }
  return email.toLowerCase();
}

export function requirePassword(value: unknown): string {
  const password = typeof value === "string" ? value : "";
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new ValidationError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new ValidationError(`Password must be at most ${MAX_PASSWORD_LENGTH} characters.`);
  }
  return password;
}

/** Parses a positive integer that came from a form field. */
export function requireId(value: unknown, field: string): number {
  const text = typeof value === "string" ? value.trim() : "";
  const number = Number(text);
  if (!Number.isInteger(number) || number <= 0) {
    throw new ValidationError(`Choose a valid ${field}.`);
  }
  return number;
}

export function requireInt(value: unknown, field: string, min: number, max: number): number {
  const text = typeof value === "string" ? value.trim() : "";
  const number = Number(text);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new ValidationError(`${field} must be a whole number between ${min} and ${max}.`);
  }
  return number;
}

/**
 * Reasons a database call fails that the visitor can act on (or at least
 * understand). Keyed by the error code the `pg` driver reports: SQLSTATE for
 * server-side problems, and the usual Node code for connection problems.
 */
const DATABASE_HINTS: Record<string, string> = {
  ECONNREFUSED: "The database is not running, or nothing is listening at the address in DATABASE_URL.",
  ENOTFOUND: "The database host named in DATABASE_URL cannot be found.",
  EAI_AGAIN: "The database host could not be looked up right now. Try again in a moment.",
  ETIMEDOUT: "The database did not answer in time. Check that it is running and reachable.",
  EHOSTUNREACH: "The database host is unreachable from this server.",
  ENETUNREACH: "The database network is unreachable from this server.",
  ECONNRESET: "The database closed the connection unexpectedly. Try again in a moment.",
  "28P01": "The database rejected the username or password in DATABASE_URL.",
  "28000": "The database rejected the login in DATABASE_URL.",
  "3D000": "The database named in DATABASE_URL does not exist.",
  "42P01": "The database is empty: its tables are missing. Load frontend/db/schema.sql into it.",
  "23502": "A required value was missing, so nothing was saved.",
  "23503": "Something else still uses that record, so it cannot be removed. Clear that data first.",
  "23505": "That value is already taken.",
  "42501": "The database user is not allowed to do that.",
  "53300": "The database has no free connections right now. Try again shortly.",
  "57P03": "The database is still starting up. Try again in a moment.",
  SELF_SIGNED_CERT_IN_CHAIN: "The database certificate is not trusted. Add ?sslmode=require to DATABASE_URL.",
  DEPTH_ZERO_SELF_SIGNED_CERT: "The database certificate is not trusted. Add ?sslmode=require to DATABASE_URL.",
};

const GENERIC = "Something went wrong. Please try again.";

function errorCode(cause: unknown): string | undefined {
  if (typeof cause === "object" && cause !== null) {
    const code = (cause as { code?: unknown }).code;
    if (typeof code === "string") {
      return code;
    }
  }
  return undefined;
}

/**
 * Turns whatever a server action caught into the one line the visitor sees.
 * The full error always goes to the server log, so the short message on the
 * page never has to carry the whole stack.
 */
export function messageOf(cause: unknown): string {
  if (cause instanceof ValidationError) {
    return cause.message;
  }
  if (cause instanceof ConfigurationError) {
    console.error("Configuration problem:", cause.message);
    return cause.message;
  }
  console.error("Unexpected failure", cause);
  const code = errorCode(cause);
  const hint = code ? DATABASE_HINTS[code] : undefined;
  return hint ?? GENERIC;
}
