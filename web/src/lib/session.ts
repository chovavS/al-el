import { ConfigurationError } from "./errors";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { SessionUser } from "./types";

/** Signed, http-only cookie - the browser can hold it but cannot read or forge it. */
const COOKIE_NAME = "f1_session";
/** Long enough to fill in ten picks without being signed out halfway through. */
const MAX_AGE_SECONDS = 12 * 60 * 60;

interface CookiePayload extends SessionUser {
  expiresAt: number;
}

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (value && value.length > 0) {
    return value;
  }
  if (process.env.NODE_ENV === "production") {
    throw new ConfigurationError("This server is missing AUTH_SECRET, so signing in is unavailable.");
  }
  // Local development only: sessions do not survive a secret change, which is fine.
  return "dev-only-insecure-secret";
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function encode(user: SessionUser): string {
  const payload: CookiePayload = { ...user, expiresAt: Date.now() + MAX_AGE_SECONDS * 1000 };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${sign(body)}`;
}

function decode(token: string | undefined): SessionUser | null {
  if (!token) {
    return null;
  }
  const separator = token.lastIndexOf(".");
  if (separator <= 0) {
    return null;
  }
  const body = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  const expected = sign(body);
  if (signature.length !== expected.length) {
    return null;
  }
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as CookiePayload;
    if (
      typeof payload.userId !== "number" ||
      typeof payload.username !== "string" ||
      typeof payload.isAdmin !== "boolean" ||
      typeof payload.expiresAt !== "number" ||
      payload.expiresAt < Date.now()
    ) {
      return null;
    }
    return { userId: payload.userId, username: payload.username, isAdmin: payload.isAdmin };
  } catch {
    return null;
  }
}

export interface SessionState {
  user: SessionUser | null;
  /** A cookie was present but unusable, usually because it expired. */
  expired: boolean;
}

/** Tells a visitor who never signed in apart from one whose session ran out. */
export async function readSession(): Promise<SessionState> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  const user = decode(token);
  return { user, expired: Boolean(token) && user === null };
}

export async function readSessionUser(): Promise<SessionUser | null> {
  return (await readSession()).user;
}

export async function startSession(user: SessionUser): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, encode(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}
