import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAction } from "@/backend/actions/auth";
import { Flash, single } from "@/frontend/Flash";
import { translator } from "@/backend/i18n";
import { readLocale } from "@/backend/locale";
import { readSessionUser } from "@/backend/session";

export const metadata = { title: "Sign in · F1 Fantasy" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (await readSessionUser()) {
    redirect("/dashboard");
  }
  const params = await searchParams;
  const t = translator(await readLocale());

  return (
    <>
      <section className="page-heading">
        <h1>{t("login.heading")}</h1>
        <p className="muted">{t("login.lead")}</p>
      </section>

      <Flash
        error={single(params.error)}
        message={single(params.message) ?? (single(params.expired) ? t("login.expired") : undefined)}
      />

      <section className="card auth-card">
        <form action={loginAction} className="stacked-form">
          <label htmlFor="username">{t("login.username")}</label>
          <input id="username" name="username" autoComplete="username" defaultValue={single(params.username) ?? ""} required />

          <label htmlFor="password">{t("login.password")}</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required />

          <div className="button-row">
            <button type="submit" className="primary-button">
              {t("login.submit")}
            </button>
            <Link className="secondary-button" href="/register">
              {t("login.create")}
            </Link>
          </div>
        </form>
      </section>
    </>
  );
}
