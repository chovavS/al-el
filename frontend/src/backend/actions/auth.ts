"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { loginUser, registerUser } from "@/backend/data/accounts";
import { db } from "@/backend/db";
import { translator } from "@/backend/i18n";
import { readLocale } from "@/backend/locale";
import { THROTTLE_MESSAGE, clearFailures, isThrottled, recordFailure } from "@/backend/rate-limit";
import { endSession, startSession } from "@/backend/session";
import { messageOf, ValidationError } from "@/backend/validation";

function backTo(path: string, error: unknown, keep?: Record<string, string>): string {
  const params = new URLSearchParams({ error: messageOf(error), ...keep });
  return `${path}?${params.toString()}`;
}

/** One bucket per address and name, so one attacker cannot lock out everyone. */
async function attemptKey(username: string): Promise<string> {
  const store = await headers();
  const forwarded = (store.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const address = forwarded || store.get("x-real-ip") || "local";
  return `${address}|${username.trim().toLowerCase()}`;
}

export async function loginAction(formData: FormData): Promise<void> {
  const username = String(formData.get("username") ?? "");
  const key = await attemptKey(username);
  let destination: string;
  try {
    if (isThrottled(key)) {
      destination = backTo("/login", new ValidationError(THROTTLE_MESSAGE), { username });
    } else {
      const user = await loginUser(db, username, formData.get("password"));
      clearFailures(key);
      await startSession(user);
      destination = "/dashboard";
    }
  } catch (cause) {
    if (cause instanceof ValidationError) {
      recordFailure(key);
    }
    destination = backTo("/login", cause, { username });
  }
  redirect(destination);
}

export async function registerAction(formData: FormData): Promise<void> {
  const username = String(formData.get("username") ?? "");
  const email = String(formData.get("email") ?? "");
  let destination: string;
  try {
    const password = String(formData.get("password") ?? "");
    if (password !== String(formData.get("confirmPassword") ?? "")) {
      throw new ValidationError("The two passwords must match.");
    }
    const user = await registerUser(db, username, email, password);
    await startSession(user);
    const t = translator(await readLocale());
    destination = "/dashboard?message=" + encodeURIComponent(t("auth.welcome"));
  } catch (cause) {
    destination = backTo("/register", cause, { username, email });
  }
  redirect(destination);
}

export async function logoutAction(): Promise<void> {
  await endSession();
  redirect("/login");
}
