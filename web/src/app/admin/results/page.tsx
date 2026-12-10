import Link from "next/link";
import { saveResultsAction } from "@/app/actions/admin";
import { Flash, single } from "@/components/Flash";
import { ImportForm, ScoreForm } from "./forms";
import { listDrivers } from "@/lib/data/drivers";
import { existingResults } from "@/lib/data/entries";
import { findRace, listRaces } from "@/lib/data/races";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { translator, type Locale } from "@/lib/i18n";
import { readLocale } from "@/lib/locale";
import { POSITIONS, sessionLabel } from "@/lib/scoring";
import { SESSION_TYPES } from "@/lib/types";
import type { Driver, SessionType } from "@/lib/types";

export const metadata = { title: "Results · Admin" };

function SlotTable({
  session,
  drivers,
  existing,
  locale,
}: {
  session: SessionType;
  drivers: Driver[];
  existing: Map<number, number>;
  locale: Locale;
}) {
  const t = translator(locale);

  return (
    <table className="data-table prediction-table">
      <thead>
        <tr>
          <th>{t("common.position")}</th>
          <th>{t("adminResults.classification", { session: sessionLabel(session, locale) })}</th>
        </tr>
      </thead>
      <tbody>
        {POSITIONS.map((position) => (
          <tr key={position}>
            <td className="position-cell">{position}</td>
            <td>
              <select
                name={`position_${position}`}
                className="driver-select"
                aria-label={t("adminResults.ariaPosition", { position, session: sessionLabel(session, locale) })}
                defaultValue={existing.get(position) ?? ""}
              >
                <option value="">{t("common.notSet")}</option>
                {drivers.map((driver) => (
                  <option key={driver.driverId} value={driver.driverId}>
                    {driver.fullName} · {driver.team}
                  </option>
                ))}
              </select>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function AdminResultsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const locale = await readLocale();
  const t = translator(locale);
  const races = await listRaces(db);
  const rawRaceId = Number(single(params.raceId) ?? 0);
  const race = Number.isInteger(rawRaceId) && rawRaceId > 0 ? await findRace(db, rawRaceId) : null;

  const drivers = await listDrivers(db);
  const sessions = race
    ? await Promise.all(
        SESSION_TYPES.map(async (session) => ({
          session,
          existing: await existingResults(db, race.raceId, session),
        })),
      )
    : [];

  return (
    <>
      <section className="page-heading">
        <h1>{t("adminResults.heading")}</h1>
        <p className="muted">{t("adminResults.lead")}</p>
      </section>

      <Flash error={single(params.error)} message={single(params.message)} />

      <section className="card">
        <h2>{t("adminResults.pick")}</h2>
        {races.length === 0 ? (
          <p className="muted">
            {t("adminResults.noRaces")} <Link href="/admin/races">{t("adminResults.addOne")}</Link>
          </p>
        ) : (
          <form method="get" action="/admin/results" className="grid-form">
            <div>
              <label htmlFor="race-select">{t("common.race")}</label>
              <select id="race-select" name="raceId" defaultValue={race ? String(race.raceId) : ""} required>
                <option value="">{t("common.chooseRace")}</option>
                {races.map((candidate) => (
                  <option key={candidate.raceId} value={candidate.raceId}>
                    {candidate.trackName} · {formatDateTime(candidate.raceDate, locale)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <button type="submit" className="secondary-button">
                {t("adminResults.load")}
              </button>
            </div>
          </form>
        )}
      </section>

      {race ? (
        <>
          <section className="card">
            <h2>
              {race.trackName} <span className="badge">{race.status}</span>
            </h2>
            <p className="muted">
              {t("dashboard.times", {
                qualifying: formatDateTime(race.qualifyingDate, locale),
                race: formatDateTime(race.raceDate, locale),
              })}
            </p>
            <ScoreForm raceId={race.raceId} locale={locale} />
            <ImportForm raceId={race.raceId} locale={locale} />
          </section>

          {sessions.map(({ session, existing }) => (
            <section className="card" key={session}>
              <h2>{sessionLabel(session, locale)}</h2>
              <form action={saveResultsAction}>
                <input type="hidden" name="raceId" value={race.raceId} />
                <input type="hidden" name="session" value={session} />
                <SlotTable session={session} drivers={drivers} existing={existing} locale={locale} />
                <div className="button-row">
                  <button type="submit" className="primary-button">
                    {t("adminResults.saveSession", { session: sessionLabel(session, locale) })}
                  </button>
                </div>
              </form>
            </section>
          ))}
        </>
      ) : null}
    </>
  );
}
