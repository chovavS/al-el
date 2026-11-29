import { redirect } from "next/navigation";
import { readSessionUser } from "./session";
import type { SessionUser } from "./types";

/** Every page that needs a signed-in user calls this first. */
export async function requireUser(): Promise<SessionUser> {
  const user = await readSessionUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

/**
 * Admin pages call this. A signed-out visitor is sent to the login page; a
 * signed-in non-admin is returned to the dashboard with an explanation, which
 * is the web equivalent of the servlet filter's 403.
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (!user.isAdmin) {
    redirect("/dashboard?error=" + encodeURIComponent("That page is for administrators only."));
  }
  return user;
}
