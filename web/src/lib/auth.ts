import { redirect } from "next/navigation";
import { translator } from "./i18n";
import { readLocale } from "./locale";
import { readSession } from "./session";
import type { SessionUser } from "./types";

/** Every page that needs a signed-in user calls this first. */
export async function requireUser(): Promise<SessionUser> {
  const session = await readSession();
  if (!session.user) {
    // An expired cookie gets an explanation; a visitor who never signed in does not.
    redirect(session.expired ? "/login?expired=1" : "/login");
  }
  return session.user;
}

/**
 * Admin pages call this. A signed-out visitor is sent to the login page; a
 * signed-in non-admin is returned to the dashboard with an explanation, which
 * is the web equivalent of the servlet filter's 403.
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (!user.isAdmin) {
    const t = translator(await readLocale());
    redirect("/dashboard?error=" + encodeURIComponent(t("auth.adminOnly")));
  }
  return user;
}
