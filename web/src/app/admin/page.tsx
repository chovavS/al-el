import { countUsers } from "@/lib/data/accounts";
import { countDrivers } from "@/lib/data/drivers";
import { countRaces } from "@/lib/data/races";
import { countPredictions, countResults } from "@/lib/data/scoring-run";
import { db } from "@/lib/db";
import { translator } from "@/lib/i18n";
import { readLocale } from "@/lib/locale";

export const metadata = { title: "Admin · F1 Fantasy" };

export default async function AdminHomePage() {
  const t = translator(await readLocale());
  const [users, drivers, races, predictions, results] = await Promise.all([
    countUsers(db),
    countDrivers(db),
    countRaces(db),
    countPredictions(db),
    countResults(db),
  ]);

  const stats = [
    { label: t("admin.statPlayers"), value: users },
    { label: t("admin.statDrivers"), value: drivers },
    { label: t("admin.statRaces"), value: races },
    { label: t("admin.statPredictions"), value: predictions },
    { label: t("admin.statResults"), value: results },
  ];

  return (
    <>
      <section className="page-heading">
        <h1>{t("admin.heading")}</h1>
        <p className="muted">{t("admin.lead")}</p>
      </section>

      <section className="card">
        <h2>{t("admin.glance")}</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>{t("admin.entity")}</th>
              <th>{t("admin.count")}</th>
            </tr>
          </thead>
          <tbody>
            {stats.map((stat) => (
              <tr key={stat.label}>
                <td>{stat.label}</td>
                <td className="points">{stat.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2>{t("admin.order")}</h2>
        <ol className="muted">
          <li>{t("admin.order1")}</li>
          <li>{t("admin.order2")}</li>
          <li>{t("admin.order3")}</li>
          <li>{t("admin.order4")}</li>
        </ol>
      </section>
    </>
  );
}
