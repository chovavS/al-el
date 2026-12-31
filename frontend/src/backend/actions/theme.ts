"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { THEME_COOKIE, isTheme } from "@/backend/theme";

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

/** Remembers the chosen theme in a cookie and returns to the same page. */
export async function setThemeAction(formData: FormData): Promise<void> {
  const value = formData.get("theme");
  if (isTheme(value)) {
    const store = await cookies();
    store.set(THEME_COOKIE, value, {
      sameSite: "lax",
      path: "/",
      maxAge: ONE_YEAR_SECONDS,
      secure: process.env.NODE_ENV === "production",
    });
  }

  const next = formData.get("next");
  const target = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  redirect(target);
}
