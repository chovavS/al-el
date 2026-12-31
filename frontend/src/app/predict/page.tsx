import Link from "next/link";
import { Flash, single } from "@/frontend/Flash";
import { PageFailure } from "@/frontend/PageFailure";
import { PredictionForm } from "@/frontend/PredictionForm";
import { TeamPredictionForm } from "@/frontend/TeamPredictionForm";
import { requireUser } from "@/backend/auth";
import { listDrivers } from "@/backend/data/drivers";
import { existingPicks, existingTeamPicks, listTeams } from "@/backend/data/entries";
import { findRace } from "@/backend/data/races";
import { db } from "@/backend/db";
import { formatDateTime } from "@/backend/format";
import { translator } from "@/backend/i18n";
import { readLocale } from "@/backend/locale";
import { readPage } from "@/backend/page-safety";
import { POSITIONS, TEAM_POSITIONS, isPredictionWindowOpen, sessionLabel } from "@/backend/scoring";
import type { SessionType } from "@/backend/types";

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
  const locale = await readLocale();
  const t = translator(locale);
  const session = parseSession(single(params.session));
  const raceId = Number(single(params.raceId) ?? 0);

  if (!Number.isInteger(raceId) || raceId <= 0) {
    return (
      <section className="card">
        <h1>{t("predict.chooseRace")}</h1>
        <p className="muted">{t("predict.openRaceHint")}</p>
        <Link className="primary-button" href="/dashboard">
          {t("predict.backToDashboard")}
        </Link>
      </section>
    );
  }

  const race = await findRace(db, raceId);
  if (!race) {
    return (
      <section className="card">
        <h1>{t("predict.notFound")}</h1>
        <Link className="primary-button" href="/dashboard">
          {t("predict.backToDashboard")}
        </Link>
      </section>
    );
  }

  const loaded = await readPage(async () => ({
    drivers: await listDrivers(db),
    picks: await existingPicks(db, user.userId, race.raceId, session),
    teams: await listTeams(db),
    teamPicks: await existingTeamPicks(db, user.userId, race.raceId, session),
  }));
  if (!loaded.ok) {
    return <PageFailure message={loaded.message} />;
  }
  const { drivers, picks, teams, teamPicks } = loaded.data;
  const isOpen = race.status === "OPEN" && isPredictionWindowOpen(race, session);

  const initialPicks: Record<number, string> = {};
  for (const position of POSITIONS) {
    const driverId = picks.get(position);
    initialPicks[position] = driverId === undefined ? "" : String(driverId);
  }

  const initialTeamPicks: Record<number, string> = {};
  for (const position of TEAM_POSITIONS) {
    initialTeamPicks[position] = teamPicks.get(position) ?? "";
  }

  return (
    <>
      <section className="page-heading">
        <h1>
          {race.trackName} — {sessionLabel(session, locale)}
        </h1>
        <p className="muted">
          {t("predict.lead", {
            qualifying: formatDateTime(race.qualifyingDate, locale),
            race: formatDateTime(race.raceDate, locale),
          })}
        </p>
      </section>

      <Flash message={single(params.saved) ? t("predict.saved") : undefined} error={single(params.error)} />

      {!isOpen ? (
        <p className="notice notice-error">
          {race.status !== "OPEN"
            ? t("predict.closedByStatus")
            : session === "QUALIFYING"
              ? t("predict.closedQualifying")
              : t("predict.closedRace")}
        </p>
      ) : null}

      <PredictionForm
        raceId={race.raceId}
        session={session}
        positions={POSITIONS}
        drivers={drivers}
        initialPicks={initialPicks}
        isOpen={isOpen}
        labels={{
          position: t("common.position"),
          driver: t("common.driver"),
          chooseDriver: t("common.chooseDriver"),
          save: t("predict.save"),
          cancel: t("predict.cancel"),
          saving: t("dashboard.saving"),
          saved: t("dashboard.saved"),
          failed: t("dashboard.saveFailed"),
          driverForPosition: t("predict.driverForPosition"),
        }}
      />

      <section className="page-heading section-heading">
        <h2>{t("predict.teamsHeading")}</h2>
        <p className="muted">{t("predict.teamsLead")}</p>
      </section>

      <TeamPredictionForm
        raceId={race.raceId}
        session={session}
        positions={TEAM_POSITIONS}
        teams={teams}
        initialPicks={initialTeamPicks}
        isOpen={isOpen}
        labels={{
          position: t("common.position"),
          team: t("common.team"),
          chooseTeam: t("common.chooseTeam"),
          save: t("predict.teamSave"),
          saving: t("dashboard.saving"),
          saved: t("dashboard.saved"),
          failed: t("dashboard.saveFailed"),
          teamForPosition: t("predict.teamForPosition"),
        }}
      />
    </>
  );
}
