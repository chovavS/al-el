import Link from "next/link";
import { submitPredictionAction } from "@/app/actions/predictions";
import { Flash, single } from "@/components/Flash";
import { PageFailure } from "@/components/PageFailure";
import { requireUser } from "@/lib/auth";
import { listDrivers } from "@/lib/data/drivers";
import { existingPicks } from "@/lib/data/entries";
import { findRace } from "@/lib/data/races";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { readPage } from "@/lib/page-safety";
import { POSITIONS, isPredictionWindowOpen, sessionLabel } from "@/lib/scoring";
import type { SessionType } from "@/lib/types";

export const metadata = { title: "Prediction · F1 Fantasy" };

function parseSession(value: string | undefined): SessionType {
  return value === "RACE" ? "RACE" : "QUALIFYING";
}

export default async function PredictPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const session = parseSession(single(params.session));
  const raceId = Number(single(params.raceId) ?? 0);

  if (!Number.isInteger(raceId) || raceId <= 0) {
    return (
      <section className="card">
        <h1>Choose a race</h1>
        <p className="muted">Open a race from your dashboard to start predicting.</p>
        <Link className="primary-button" href="/dashboard">
          Back to the dashboard
        </Link>
      </section>
    );
  }

  const race = await findRace(db, raceId);
  if (!race) {
    return (
      <section className="card">
        <h1>Race not found</h1>
        <Link className="primary-button" href="/dashboard">
          Back to the dashboard
        </Link>
      </section>
    );
  }

  const loaded = await readPage(async () => ({
    drivers: await listDrivers(db),
    picks: await existingPicks(db, user.userId, race.raceId, session),
  }));
  if (!loaded.ok) {
    return <PageFailure message={loaded.message} />;
  }
  const { drivers, picks } = loaded.data;
  const isOpen = race.status === "OPEN" && isPredictionWindowOpen(race, session);

  return (
    <>
      <section className="page-heading">
        <h1>
          {race.trackName} — {sessionLabel(session)}
        </h1>
        <p className="muted">
          Pick the driver you expect in each of the top 10 positions. Qualifying {formatDateTime(race.qualifyingDate)} ·
          Race {formatDateTime(race.raceDate)}
        </p>
      </section>

      <Flash message={single(params.saved) ? "Your prediction was saved." : undefined} error={single(params.error)} />

      {!isOpen ? (
        <p className="notice notice-error">
          {race.status !== "OPEN"
            ? "Predictions for this race are closed."
            : session === "QUALIFYING"
              ? "Qualifying for this race has already started, so its predictions are closed."
              : "This race has already started, so its predictions are closed."}
        </p>
      ) : null}

      <section className="card">
        <form action={submitPredictionAction}>
          <input type="hidden" name="raceId" value={race.raceId} />
          <input type="hidden" name="session" value={session} />

          <table className="data-table prediction-table">
            <thead>
              <tr>
                <th>Position</th>
                <th>Driver</th>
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
                      aria-label={`Driver for position ${position}`}
                      defaultValue={picks.get(position) ?? ""}
                      disabled={!isOpen}
                    >
                      <option value="">— choose a driver —</option>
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

          <div className="button-row">
            <button type="submit" className="primary-button" disabled={!isOpen}>
              Save prediction
            </button>
            <Link className="secondary-button" href="/dashboard">
              Cancel
            </Link>
          </div>
        </form>
      </section>
    </>
  );
}
