import Link from "next/link";
import { Flash, single } from "@/frontend/Flash";
import { DriverAvatar, TeamAvatar } from "@/frontend/Avatars";
import { PageFailure } from "@/frontend/PageFailure";
import { requireUser } from "@/backend/auth";
import { findProfile } from "@/backend/data/accounts";
import { predictionsForUserRace, teamPredictionsForUserRace } from "@/backend/data/entries";
import { listRaces, nextOpenRace } from "@/backend/data/races";
import { db } from "@/backend/db";
import { formatDateTime } from "@/backend/format";
import { translator } from "@/backend/i18n";
import { readLocale } from "@/backend/locale";
import { readPage } from "@/backend/page-safety";
import { isPredictionWindowOpen, sessionLabel, statusLabel } from "@/backend/scoring";

export const metadata = { title: "Dashboard · F1 Fantasy" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const locale = await readLocale();
  const t = translator(locale);

  const loaded = await readPage(async () => {
    const [profile, races, openRace] = await Promise.all([
      findProfile(db, user.userId),
      listRaces(db),
      nextOpenRace(db),
    ]);
    const myPredictions = openRace ? await predictionsForUserRace(db, user.userId, openRace.raceId) : [];
    const myTeamPicks = openRace ? await teamPredictionsForUserRace(db, user.userId, openRace.raceId) : [];
    return { profile, races, openRace, myPredictions, myTeamPicks };
  });
  if (!loaded.ok) {
    return <PageFailure message={loaded.message} />;
  }
  const { profile, races, openRace, myPredictions, myTeamPicks } = loaded.data;

  return (
    <>
      <Flash error={single(params.error)} message={single(params.message)} />

      <section className="page-heading">
        <h1>{t("dashboard.hello", { name: user.username })}</h1>
        <p className="muted">
          {t("dashboard.yourTotal")} <strong className="points">{profile?.totalPoints ?? 0}</strong>{" "}
          {t("common.points")}
        </p>
      </section>

      {openRace ? (
        <section className="card">
          <h2>{t("dashboard.nextRace", { track: openRace.trackName })}</h2>
          <p className="muted">
            {t("dashboard.times", {
              qualifying: formatDateTime(openRace.qualifyingDate, locale),
              race: formatDateTime(openRace.raceDate, locale),
            })}
          </p>
          <div className="button-row">
            <Link className="primary-button" href={`/predict?raceId=${openRace.raceId}&session=QUALIFYING`}>
              {t("dashboard.predictQualifying")}
            </Link>
            <Link className="primary-button" href={`/predict?raceId=${openRace.raceId}&session=RACE`}>
              {t("dashboard.predictRace")}
            </Link>
          </div>

          <h3>{t("dashboard.yourPicks")}</h3>
          {myPredictions.length === 0 ? (
            <p className="muted">{t("dashboard.noPicks")}</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t("common.session")}</th>
                  <th>{t("common.position")}</th>
                  <th>{t("common.driver")}</th>
                  <th>{t("common.points")}</th>
                </tr>
              </thead>
              <tbody>
                {myPredictions.map((prediction) => (
                  <tr key={`${prediction.sessionType}-${prediction.predictedPosition}`}>
                    <td>{sessionLabel(prediction.sessionType, locale)}</td>
                    <td>{prediction.predictedPosition}</td>
                    <td>
                      <span className="player-cell">
                        <DriverAvatar
                          name={prediction.driverName}
                          team={prediction.driverTeam}
                          imageUrl={prediction.driverImageUrl}
                        />
                        {prediction.driverName}
                      </span>
                    </td>
                    <td>
                      {prediction.pointsEarned}
                      {prediction.penaltyPoints > 0 ? (
                        <span className="muted"> ({t("dashboard.penalty", { points: prediction.penaltyPoints })})</span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {myTeamPicks.length > 0 ? (
            <>
              <h3>{t("dashboard.teamPicks")}</h3>
              <ul className="team-picks">
                {myTeamPicks.map((pick) => (
                  <li key={`${pick.sessionType}-${pick.predictedPosition}`}>
                    <span className="muted">{sessionLabel(pick.sessionType, locale)}</span>{" "}
                    {pick.predictedPosition}.{" "}
                    <span className="player-cell">
                      <TeamAvatar team={pick.team} />
                      {pick.team}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
      ) : null}

      <section className="card">
        <h2>{t("dashboard.calendar")}</h2>
        {races.length === 0 ? (
          <p className="muted">{t("dashboard.noRaces")}</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("common.track")}</th>
                <th>{t("common.qualifying")}</th>
                <th>{t("common.race")}</th>
                <th>{t("common.status")}</th>
                <th>{t("common.prediction")}</th>
              </tr>
            </thead>
            <tbody>
              {races.map((race) => {
                const qualifyingOpen = race.status === "OPEN" && isPredictionWindowOpen(race, "QUALIFYING");
                const raceOpen = race.status === "OPEN" && isPredictionWindowOpen(race, "RACE");
                return (
                <tr key={race.raceId}>
                  <td>{race.trackName}</td>
                  <td>{formatDateTime(race.qualifyingDate, locale)}</td>
                  <td>{formatDateTime(race.raceDate, locale)}</td>
                  <td>
                    <span className={`badge badge-${race.status}`}>{statusLabel(race.status, locale)}</span>
                  </td>
                  <td>
                    {qualifyingOpen ? (
                      <Link href={`/predict?raceId=${race.raceId}&session=QUALIFYING`}>
                        {t("session.QUALIFYING")}
                      </Link>
                    ) : null}
                    {qualifyingOpen && raceOpen ? " · " : null}
                    {raceOpen ? (
                      <Link href={`/predict?raceId=${race.raceId}&session=RACE`}>{t("session.RACE")}</Link>
                    ) : null}
                    {!qualifyingOpen && !raceOpen ? <span className="muted">{t("common.closed")}</span> : null}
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
