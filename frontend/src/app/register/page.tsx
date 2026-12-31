import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "@/backend/actions/auth";
import { Flash, single } from "@/frontend/Flash";
import { translator } from "@/backend/i18n";
import { readLocale } from "@/backend/locale";
import { readSessionUser } from "@/backend/session";

export const metadata = { title: "Register · F1 Fantasy" };

export default async function RegisterPage({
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
        <h1>{t("register.heading")}</h1>
        <p className="muted">{t("register.lead")}</p>
      </section>

      <Flash error={single(params.error)} message={single(params.message)} />

      <section className="card auth-card">
        <form action={registerAction} className="stacked-form">
          <label htmlFor="username">{t("login.username")}</label>
          <input
            id="username"
            name="username"
            autoComplete="username"
            defaultValue={single(params.username) ?? ""}
            minLength={3}
            maxLength={50}
            required
          />

          <label htmlFor="email">{t("register.email")}</label>
          <input id="email" name="email" type="email" autoComplete="email" defaultValue={single(params.email) ?? ""} required />

          <label htmlFor="password">{t("login.password")}</label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />

          <label htmlFor="confirmPassword">{t("register.repeat")}</label>
          <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required />

          <div className="button-row">
            <button type="submit" className="primary-button">
              {t("register.submit")}
            </button>
            <Link className="secondary-button" href="/login">
              {t("register.haveAccount")}
            </Link>
          </div>
        </form>
      </section>
    </>
  );
}
