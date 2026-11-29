"use server";

import { redirect } from "next/navigation";
import { loginUser, registerUser } from "@/lib/data/accounts";
import { db } from "@/lib/db";
import { endSession, startSession } from "@/lib/session";
import { messageOf, ValidationError } from "@/lib/validation";

function backTo(path: string, error: unknown, keep?: Record<string, string>): string {
  const params = new URLSearchParams({ error: messageOf(error), ...keep });
  return `${path}?${params.toString()}`;
}

export async function loginAction(formData: FormData): Promise<void> {
  const username = String(formData.get("username") ?? "");
  let destination: string;
  try {
    const user = await loginUser(db, username, formData.get("password"));
    await startSession(user);
    destination = "/dashboard";
  } catch (cause) {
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
    destination = "/dashboard?message=" + encodeURIComponent("Welcome! Your account is ready.");
  } catch (cause) {
    destination = backTo("/register", cause, { username, email });
  }
  redirect(destination);
}

export async function logoutAction(): Promise<void> {
  await endSession();
  redirect("/login");
}
