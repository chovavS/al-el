import { deleteRaceAction, saveRaceAction, setRaceStatusAction } from "@/backend/actions/admin";
import { Flash, single } from "@/frontend/Flash";
import { listRaces } from "@/backend/data/races";
import { db } from "@/backend/db";
import { formatDateTime, toDateTimeLocalValue } from "@/backend/format";
import { translator } from "@/backend/i18n";
import { readLocale } from "@/backend/locale";
import { statusLabel } from "@/backend/scoring";
import { RACE_STATUSES } from "@/backend/types";

export const metadata = { title: "Races · Admin" };

export default async function AdminRacesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const locale = await readLocale();
  const t = translator(locale);
  const races = await listRaces(db);

  return (
    <>
      <section className="page-heading">
        <h1>{t("adminRaces.heading")}</h1>
        <p className="muted">{t("adminRaces.lead")}</p>
      </section>

      <Flash error={single(params.error)} message={single(params.message)} />

      <section className="card">
        <h2>{t("adminRaces.add")}</h2>
        <form action={saveRaceAction} className="grid-form">
          <div>
            <label htmlFor="new-track">{t("common.track")}</label>
            <input id="new-track" name="trackName" maxLength={120} required />
          </div>
          <div>
            <label htmlFor="new-qualifying">{t("adminRaces.qualifyingUtc")}</label>
            <input id="new-qualifying" name="qualifyingDate" type="datetime-local" required />
          </div>
          <div>
            <label htmlFor="new-race">{t("adminRaces.raceUtc")}</label>
            <input id="new-race" name="raceDate" type="datetime-local" required />
          </div>
          <div>
            <label htmlFor="new-status">{t("common.status")}</label>
            <select id="new-status" name="status" defaultValue="OPEN">
              {RACE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {statusLabel(status, locale)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <button type="submit" className="primary-button">
              {t("adminRaces.addButton")}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>{t("adminRaces.calendar", { count: races.length })}</h2>
        {races.length === 0 ? (
          <p className="muted">{t("adminRaces.empty")}</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("common.race")}</th>
                <th>{t("common.status")}</th>
                <th>{t("common.delete")}</th>
              </tr>
            </thead>
            <tbody>
              {races.map((race) => (
                <tr key={race.raceId}>
                  <td colSpan={2}>
                    <form action={saveRaceAction} className="grid-form">
                      <input type="hidden" name="raceId" value={race.raceId} />
                      <div>
                        <label htmlFor={`track-${race.raceId}`}>{t("common.track")}</label>
                        <input
                          id={`track-${race.raceId}`}
                          name="trackName"
                          defaultValue={race.trackName}
                          maxLength={120}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`qualifying-${race.raceId}`}>{t("adminRaces.qualifyingUtc")}</label>
                        <input
                          id={`qualifying-${race.raceId}`}
                          name="qualifyingDate"
                          type="datetime-local"
                          defaultValue={toDateTimeLocalValue(race.qualifyingDate)}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`race-${race.raceId}`}>{t("adminRaces.raceUtc")}</label>
                        <input
                          id={`race-${race.raceId}`}
                          name="raceDate"
                          type="datetime-local"
                          defaultValue={toDateTimeLocalValue(race.raceDate)}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`status-${race.raceId}`}>{t("common.status")}</label>
                        <select id={`status-${race.raceId}`} name="status" defaultValue={race.status}>
                          {RACE_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {statusLabel(status, locale)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="button-row">
                        <button type="submit" className="secondary-button">
                          {t("common.save")}
                        </button>
                        <span className="muted">
                          {t("adminRaces.raceDay", { date: formatDateTime(race.raceDate, locale) })}
                        </span>
                      </div>
                    </form>
                  </td>
                  <td>
                    <form action={deleteRaceAction}>
                      <input type="hidden" name="raceId" value={race.raceId} />
                      <button type="submit" className="danger-button">
                        {t("common.delete")}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card">
        <h2>{t("adminRaces.window")}</h2>
        <form action={setRaceStatusAction} className="grid-form">
          <div>
            <label htmlFor="status-race">{t("common.race")}</label>
            <select id="status-race" name="raceId" required>
              {races.map((race) => (
                <option key={race.raceId} value={race.raceId}>
                  {race.trackName} ({statusLabel(race.status, locale)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="status-value">{t("adminRaces.newStatus")}</label>
            <select id="status-value" name="status" defaultValue="CLOSED">
              {RACE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {statusLabel(status, locale)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <button type="submit" className="secondary-button">
              {t("adminRaces.changeStatus")}
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
