import Link from "next/link";
import { Flash, single } from "@/components/Flash";
import { PageFailure } from "@/components/PageFailure";
import { requireUser } from "@/lib/auth";
import { findProfile } from "@/lib/data/accounts";
import { predictionsForUserRace } from "@/lib/data/entries";
import { listRaces, nextOpenRace } from "@/lib/data/races";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { readPage } from "@/lib/page-safety";
import { isPredictionWindowOpen, sessionLabel, statusLabel } from "@/lib/scoring";

export const metadata = { title: "Dashboard · F1 Fantasy" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const params = await searchParams;

  const loaded = await readPage(async () => {
    const [profile, races, openRace] = await Promise.all([
      findProfile(db, user.userId),
      listRaces(db),
      nextOpenRace(db),
    ]);
    const myPredictions = openRace ? await predictionsForUserRace(db, user.userId, openRace.raceId) : [];
    return { profile, races, openRace, myPredictions };
  });
  if (!loaded.ok) {
    return <PageFailure message={loaded.message} />;
  }
  const { profile, races, openRace, myPredictions } = loaded.data;

  return (
    <>
      <Flash error={single(params.error)} message={single(params.message)} />

      <section className="page-heading">
        <h1>Hello, {user.username}</h1>
        <p className="muted">
          Your total: <strong className="points">{profile?.totalPoints ?? 0}</strong> points
        </p>
      </section>

      {openRace ? (
        <section className="card">
          <h2>Next race: {openRace.trackName}</h2>
          <p className="muted">
            Qualifying {formatDateTime(openRace.qualifyingDate)} · Race {formatDateTime(openRace.raceDate)}
          </p>
          <div className="button-row">
            <Link className="primary-button" href={`/predict?raceId=${openRace.raceId}&session=QUALIFYING`}>
              Predict qualifying
            </Link>
            <Link className="primary-button" href={`/predict?raceId=${openRace.raceId}&session=RACE`}>
              Predict race
            </Link>
          </div>

          <h3>Your picks for this race</h3>
          {myPredictions.length === 0 ? (
            <p className="muted">You have not predicted this race yet.</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Session</th>
                  <th>Position</th>
                  <th>Driver</th>
                  <th>Points</th>
                </tr>
              </thead>
              <tbody>
                {myPredictions.map((prediction) => (
                  <tr key={`${prediction.sessionType}-${prediction.predictedPosition}`}>
                    <td>{sessionLabel(prediction.sessionType)}</td>
                    <td>{prediction.predictedPosition}</td>
                    <td>{prediction.driverName}</td>
                    <td>{prediction.pointsEarned}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ) : null}

      <section className="card">
        <h2>Race calendar</h2>
        {races.length === 0 ? (
          <p className="muted">No races have been published yet.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Track</th>
                <th>Qualifying</th>
                <th>Race</th>
                <th>Status</th>
                <th>Prediction</th>
              </tr>
            </thead>
            <tbody>
              {races.map((race) => {
                const qualifyingOpen = race.status === "OPEN" && isPredictionWindowOpen(race, "QUALIFYING");
                const raceOpen = race.status === "OPEN" && isPredictionWindowOpen(race, "RACE");
                return (
                <tr key={race.raceId}>
                  <td>{race.trackName}</td>
                  <td>{formatDateTime(race.qualifyingDate)}</td>
                  <td>{formatDateTime(race.raceDate)}</td>
                  <td>
                    <span className={`badge badge-${race.status}`}>{statusLabel(race.status)}</span>
                  </td>
                  <td>
                    {qualifyingOpen ? (
                      <Link href={`/predict?raceId=${race.raceId}&session=QUALIFYING`}>Qualifying</Link>
                    ) : null}
                    {qualifyingOpen && raceOpen ? " · " : null}
                    {raceOpen ? <Link href={`/predict?raceId=${race.raceId}&session=RACE`}>Race</Link> : null}
                    {!qualifyingOpen && !raceOpen ? <span className="muted">Closed</span> : null}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
