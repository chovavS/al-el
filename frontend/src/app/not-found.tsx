import Link from "next/link";
import { translator } from "@/backend/i18n";
import { readLocale } from "@/backend/locale";

export default async function NotFound() {
  const t = translator(await readLocale());

  return (
    <section className="card">
      <h1>{t("notFound.heading")}</h1>
      <p className="muted">{t("notFound.body")}</p>
      <div className="button-row">
        <Link className="primary-button" href="/">
          {t("error.back")}
        </Link>
        <Link className="secondary-button" href="/leaderboard">
          {t("notFound.leaderboard")}
        </Link>
      </div>
    </section>
  );
}
