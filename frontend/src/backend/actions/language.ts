"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LOCALE_COOKIE, isLocale } from "@/backend/i18n";

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

/** Remembers the chosen language in a cookie and returns to the same page. */
export async function setLocaleAction(formData: FormData): Promise<void> {
  const value = formData.get("locale");
  if (isLocale(value)) {
    const store = await cookies();
    store.set(LOCALE_COOKIE, value, {
      sameSite: "lax",
      path: "/",
      maxAge: ONE_YEAR_SECONDS,
      secure: process.env.NODE_ENV === "production",
    });
  }

  // Only a local path may be used, so the form cannot become an open redirect.
  const next = formData.get("next");
  const target = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  redirect(target);
}
