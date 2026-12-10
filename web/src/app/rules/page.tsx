import Link from "next/link";
import { translator } from "@/lib/i18n";
import { readLocale } from "@/lib/locale";

export const metadata = { title: "Rules · F1 Fantasy" };

const ROWS = [
  { key: "rules.exact", points: 10 },
  { key: "rules.oneOff", points: 5 },
  { key: "rules.twoOff", points: 2 },
  { key: "rules.miss", points: 0 },
] as const;

export default async function RulesPage() {
  const t = translator(await readLocale());

  return (
    <>
      <section className="page-heading">
        <h1>{t("rules.heading")}</h1>
        <p className="muted">{t("rules.lead")}</p>
      </section>

      <section className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t("rules.tableResult")}</th>
              <th>{t("rules.tablePoints")}</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.key}>
                <td>{t(row.key)}</td>
                <td className="points">{row.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <p className="muted">{t("rules.note")}</p>
        <div className="button-row">
          <Link className="secondary-button" href="/dashboard">
            {t("rules.back")}
          </Link>
          <Link className="secondary-button" href="/leaderboard">
            {t("nav.leaderboard")}
          </Link>
        </div>
      </section>
    </>
  );
}
