/**
 * Server-side validation. Client-side hints are a convenience; every rule is
 * enforced here, because this is where it actually counts.
 */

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

/** Form value -> message, so actions can redirect with a readable reason. */
export function messageOf(cause: unknown): string {
  if (cause instanceof ValidationError) {
    return cause.message;
  }
  console.error("Unexpected failure", cause);
  return "Something went wrong. Please try again.";
}
