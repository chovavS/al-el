import Link from "next/link";
import { logoutAction } from "@/backend/actions/auth";
import { LanguageSwitcher } from "@/frontend/LanguageSwitcher";
import { ThemeToggle } from "@/frontend/ThemeToggle";
import { PlayerAvatar } from "@/frontend/Avatars";
import type { Locale } from "@/backend/i18n";
import { translator } from "@/backend/i18n";
import { readSessionUser } from "@/backend/session";
import type { Theme } from "@/backend/theme";

/** The navigation shell. The session is read on the server, never in the browser. */
export async function SiteHeader({ locale, theme }: { locale: Locale; theme: Theme }) {
  const user = await readSessionUser();
  const t = translator(locale);

  return (
    <header className="site-header">
      <Link className="brand" href="/">
        F1 <span>Fantasy</span>
      </Link>
      <nav className="site-nav">
        {user ? (
          <>
            <Link href="/dashboard">{t("nav.dashboard")}</Link>
            <Link href="/leaderboard">{t("nav.leaderboard")}</Link>
            <Link href="/players">{t("nav.players")}</Link>
            <Link href="/rules">{t("nav.rules")}</Link>
            {user.isAdmin ? <Link href="/admin">{t("nav.admin")}</Link> : null}
            <span className="signed-in-as">
              <PlayerAvatar username={user.username} size={22} /> {t("nav.signedInAs")} <strong>{user.username}</strong>
            </span>
            <form action={logoutAction} className="inline-form">
              <button type="submit" className="link-button">
                {t("nav.signOut")}
              </button>
            </form>
          </>
        ) : (
          <>
            <Link href="/login">{t("nav.signIn")}</Link>
            <Link href="/register">{t("nav.register")}</Link>
            <Link href="/rules">{t("nav.rules")}</Link>
          </>
        )}
        <ThemeToggle theme={theme} label={t(theme === "dark" ? "theme.toLight" : "theme.toDark")} />
        <LanguageSwitcher locale={locale} />
      </nav>
    </header>
  );
}
