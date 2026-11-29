import Link from "next/link";
import { saveResultsAction } from "@/app/actions/admin";
import { Flash, single } from "@/components/Flash";
import { ImportForm, ScoreForm } from "./forms";
import { listDrivers } from "@/lib/data/drivers";
import { existingResults } from "@/lib/data/entries";
import { findRace, listRaces } from "@/lib/data/races";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { POSITIONS, sessionLabel } from "@/lib/scoring";
import { SESSION_TYPES } from "@/lib/types";
import type { Driver, SessionType } from "@/lib/types";

export const metadata = { title: "Results · Admin" };

function SlotTable({
  session,
  drivers,
  existing,
}: {
  session: SessionType;
  drivers: Driver[];
  existing: Map<number, number>;
}) {
  return (
    <table className="data-table prediction-table">
      <thead>
        <tr>
          <th>Position</th>
          <th>{sessionLabel(session)} classification</th>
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
                aria-label={`${sessionLabel(session)} position ${position}`}
                defaultValue={existing.get(position) ?? ""}
              >
                <option value="">— not set —</option>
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
        <h1>Results &amp; scoring</h1>
        <p className="muted">
          Enter the top 10 of each session, then score the race. Scoring is safe to run again: only the difference is
          added to each total.
        </p>
      </section>

      <Flash error={single(params.error)} message={single(params.message)} />

      <section className="card">
        <h2>Pick a race</h2>
        {races.length === 0 ? (
          <p className="muted">
            No races yet. <Link href="/admin/races">Add one first.</Link>
          </p>
        ) : (
          <form method="get" action="/admin/results" className="grid-form">
            <div>
              <label htmlFor="race-select">Race</label>
              <select id="race-select" name="raceId" defaultValue={race ? String(race.raceId) : ""} required>
                <option value="">— choose a race —</option>
                {races.map((candidate) => (
                  <option key={candidate.raceId} value={candidate.raceId}>
                    {candidate.trackName} · {formatDateTime(candidate.raceDate)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <button type="submit" className="secondary-button">
                Load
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
              Qualifying {formatDateTime(race.qualifyingDate)} · Race {formatDateTime(race.raceDate)}
            </p>
            <ScoreForm raceId={race.raceId} />
            <ImportForm raceId={race.raceId} />
          </section>

          {sessions.map(({ session, existing }) => (
            <section className="card" key={session}>
              <h2>{sessionLabel(session)}</h2>
              <form action={saveResultsAction}>
                <input type="hidden" name="raceId" value={race.raceId} />
                <input type="hidden" name="session" value={session} />
                <SlotTable session={session} drivers={drivers} existing={existing} />
                <div className="button-row">
                  <button type="submit" className="primary-button">
                    Save {sessionLabel(session).toLowerCase()}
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
