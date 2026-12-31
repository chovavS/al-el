import { importSeasonAction } from "@/backend/actions/admin";
import { Flash, single } from "@/frontend/Flash";
import { countUsers } from "@/backend/data/accounts";
import { countDrivers } from "@/backend/data/drivers";
import { countRaces, listRaces } from "@/backend/data/races";
import { countPredictions, countResults } from "@/backend/data/scoring-run";
import { db } from "@/backend/db";
import { translator } from "@/backend/i18n";
import { readLocale } from "@/backend/locale";

export const metadata = { title: "Admin · F1 Fantasy" };

export default async function AdminHomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const t = translator(await readLocale());
  const [users, drivers, races, predictions, results, calendar] = await Promise.all([
    countUsers(db),
    countDrivers(db),
    countRaces(db),
    countPredictions(db),
    countResults(db),
    listRaces(db),
  ]);

  // The season to import next: the year after the last race already in the calendar.
  const lastYear = calendar.reduce((latest, race) => Math.max(latest, race.raceDate.getUTCFullYear()), 0);
  const nextSeason = lastYear > 0 ? lastYear + 1 : new Date().getUTCFullYear() + 1;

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

      <Flash error={single(params.error)} message={single(params.message)} />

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
        <h2>{t("adminImport.heading")}</h2>
        <p className="muted">{t("adminImport.lead")}</p>
        <form action={importSeasonAction} className="grid-form">
          <div>
            <label htmlFor="import-season-year">{t("adminImport.season")}</label>
            <input
              id="import-season-year"
              name="season"
              type="number"
              min={1950}
              max={2100}
              defaultValue={nextSeason}
              required
            />
          </div>
          <div>
            <button type="submit" className="primary-button">
              {t("adminImport.button")}
            </button>
          </div>
        </form>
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
