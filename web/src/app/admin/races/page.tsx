import { deleteRaceAction, saveRaceAction, setRaceStatusAction } from "@/app/actions/admin";
import { Flash, single } from "@/components/Flash";
import { listRaces } from "@/lib/data/races";
import { db } from "@/lib/db";
import { formatDateTime, toDateTimeLocalValue } from "@/lib/format";
import { RACE_STATUSES } from "@/lib/types";

export const metadata = { title: "Races · Admin" };

export default async function AdminRacesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const races = await listRaces(db);

  return (
    <>
      <section className="page-heading">
        <h1>Races</h1>
        <p className="muted">
          Dates and times are in UTC. A race must be <strong>Open</strong> before players can predict it.
        </p>
      </section>

      <Flash error={single(params.error)} message={single(params.message)} />

      <section className="card">
        <h2>Add a race</h2>
        <form action={saveRaceAction} className="grid-form">
          <div>
            <label htmlFor="new-track">Track</label>
            <input id="new-track" name="trackName" maxLength={120} required />
          </div>
          <div>
            <label htmlFor="new-qualifying">Qualifying (UTC)</label>
            <input id="new-qualifying" name="qualifyingDate" type="datetime-local" required />
          </div>
          <div>
            <label htmlFor="new-race">Race (UTC)</label>
            <input id="new-race" name="raceDate" type="datetime-local" required />
          </div>
          <div>
            <label htmlFor="new-status">Status</label>
            <select id="new-status" name="status" defaultValue="OPEN">
              {RACE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
          <div>
            <button type="submit" className="primary-button">
              Add race
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Calendar ({races.length})</h2>
        {races.length === 0 ? (
          <p className="muted">No races yet.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Race</th>
                <th>Status</th>
                <th>Delete</th>
              </tr>
            </thead>
            <tbody>
              {races.map((race) => (
                <tr key={race.raceId}>
                  <td colSpan={2}>
                    <form action={saveRaceAction} className="grid-form">
                      <input type="hidden" name="raceId" value={race.raceId} />
                      <div>
                        <label htmlFor={`track-${race.raceId}`}>Track</label>
                        <input
                          id={`track-${race.raceId}`}
                          name="trackName"
                          defaultValue={race.trackName}
                          maxLength={120}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`qualifying-${race.raceId}`}>Qualifying (UTC)</label>
                        <input
                          id={`qualifying-${race.raceId}`}
                          name="qualifyingDate"
                          type="datetime-local"
                          defaultValue={toDateTimeLocalValue(race.qualifyingDate)}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`race-${race.raceId}`}>Race (UTC)</label>
                        <input
                          id={`race-${race.raceId}`}
                          name="raceDate"
                          type="datetime-local"
                          defaultValue={toDateTimeLocalValue(race.raceDate)}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`status-${race.raceId}`}>Status</label>
                        <select id={`status-${race.raceId}`} name="status" defaultValue={race.status}>
                          {RACE_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="button-row">
                        <button type="submit" className="secondary-button">
                          Save
                        </button>
                        <span className="muted">Race day {formatDateTime(race.raceDate)}</span>
                      </div>
                    </form>
                  </td>
                  <td>
                    <form action={deleteRaceAction}>
                      <input type="hidden" name="raceId" value={race.raceId} />
                      <button type="submit" className="danger-button">
                        Delete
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
        <h2>Close or finish the prediction window</h2>
        <form action={setRaceStatusAction} className="grid-form">
          <div>
            <label htmlFor="status-race">Race</label>
            <select id="status-race" name="raceId" required>
              {races.map((race) => (
                <option key={race.raceId} value={race.raceId}>
                  {race.trackName} ({race.status})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="status-value">New status</label>
            <select id="status-value" name="status" defaultValue="CLOSED">
              {RACE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
          <div>
            <button type="submit" className="secondary-button">
              Change status
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
