import type { SqlDatabase, SqlRunner } from "../sql";
import {
  MAX_POSITION,
  MAX_TEAM_POSITION,
  isPredictablePosition,
  isPredictionWindowOpen,
  isTeamPosition,
} from "../scoring";
import { listDrivers } from "./drivers";
import { findRace } from "./races";
import { ValidationError } from "../validation";
import type {
  IncidentKind,
  IncidentRow,
  PredictionRow,
  PredictionView,
  ResultRow,
  SessionType,
  TeamPredictionRow,
  TeamPredictionView,
} from "../types";
import { INCIDENT_KINDS } from "../types";

/* -------------------------------------------------------------- predictions */

export async function predictionsForUserRace(
  database: SqlRunner,
  userId: number,
  raceId: number,
): Promise<PredictionView[]> {
  const rows = await database.query<{
    session_type: SessionType;
    predicted_position: number;
    full_name: string;
    team: string;
    image_url: string | null;
    points_earned: number;
    penalty_points: number;
  }>(
    `SELECT p.session_type, p.predicted_position, d.full_name, d.team, d.image_url,
            p.points_earned, p.penalty_points
       FROM predictions p
       JOIN drivers d ON d.driver_id = p.driver_id
      WHERE p.user_id = $1 AND p.race_id = $2
      ORDER BY p.session_type ASC, p.predicted_position ASC`,
    [userId, raceId],
  );
  return rows.map((row) => ({
    sessionType: row.session_type,
    predictedPosition: row.predicted_position,
    driverName: row.full_name,
    driverTeam: row.team,
    driverImageUrl: row.image_url,
    pointsEarned: row.points_earned,
    penaltyPoints: row.penalty_points,
  }));
}

/** Position -> driver id, for pre-filling the prediction form. */
export async function existingPicks(
  database: SqlRunner,
  userId: number,
  raceId: number,
  session: SessionType,
): Promise<Map<number, number>> {
  const rows = await database.query<{ predicted_position: number; driver_id: number }>(
    `SELECT predicted_position, driver_id
       FROM predictions
      WHERE user_id = $1 AND race_id = $2 AND session_type = $3`,
    [userId, raceId, session],
  );
  return new Map(rows.map((row) => [row.predicted_position, row.driver_id]));
}

function validatePicks(picks: Map<number, number>): void {
  if (picks.size === 0) {
    throw new ValidationError("You must fill at least one position.");
  }
  const chosen = new Set<number>();
  for (const [position, driverId] of picks) {
    if (!isPredictablePosition(position)) {
      throw new ValidationError(`Positions must be between 1 and ${MAX_POSITION}.`);
    }
    if (!Number.isInteger(driverId) || driverId <= 0) {
      throw new ValidationError(`Choose a driver for position ${position}.`);
    }
    if (chosen.has(driverId)) {
      throw new ValidationError("Each driver can appear only once.");
    }
    chosen.add(driverId);
  }
}

/**
 * A prediction is replaced as a whole: either all chosen positions are stored
 * or none, which is why the write runs inside one transaction.
 */
export async function submitPredictions(
  database: SqlDatabase,
  userId: number,
  raceId: number,
  session: SessionType,
  picks: Map<number, number>,
): Promise<void> {
  validatePicks(picks);

  await database.transaction(async (tx) => {
    const race = await findRace(tx, raceId);
    if (!race) {
      throw new ValidationError("Race not found.");
    }
    if (race.status !== "OPEN") {
      throw new ValidationError("Predictions for this race are closed.");
    }
    if (!isPredictionWindowOpen(race, session)) {
      throw new ValidationError(
        session === "QUALIFYING"
          ? "Qualifying for this race has already started, so its predictions are closed."
          : "This race has already started, so its predictions are closed.",
      );
    }
    const knownDrivers = new Set((await listDrivers(tx)).map((driver) => driver.driverId));
    for (const driverId of picks.values()) {
      if (!knownDrivers.has(driverId)) {
        throw new ValidationError("Unknown driver selected.");
      }
    }

    await tx.query("DELETE FROM predictions WHERE user_id = $1 AND race_id = $2 AND session_type = $3", [
      userId,
      raceId,
      session,
    ]);
    const ordered = [...picks.entries()].sort((left, right) => left[0] - right[0]);
    for (const [position, driverId] of ordered) {
      await tx.query(
        `INSERT INTO predictions (user_id, race_id, driver_id, session_type, predicted_position)
         VALUES ($1, $2, $3, $4, $5)`,
        [userId, raceId, driverId, session, position],
      );
    }
  });
}

export async function predictionsForRace(database: SqlRunner, raceId: number): Promise<PredictionRow[]> {
  const rows = await database.query<{
    prediction_id: number;
    user_id: number;
    race_id: number;
    driver_id: number;
    session_type: SessionType;
    predicted_position: number;
    points_earned: number;
    penalty_points: number;
  }>(
    `SELECT prediction_id, user_id, race_id, driver_id, session_type, predicted_position,
            points_earned, penalty_points
       FROM predictions
      WHERE race_id = $1`,
    [raceId],
  );
  return rows.map((row) => ({
    predictionId: row.prediction_id,
    userId: row.user_id,
    raceId: row.race_id,
    driverId: row.driver_id,
    sessionType: row.session_type,
    predictedPosition: row.predicted_position,
    pointsEarned: row.points_earned,
    penaltyPoints: row.penalty_points,
  }));
}

/* --------------------------------------------------------- team predictions */

/** The teams of the roster, in grid order (by the lowest car number). */
export async function listTeams(database: SqlRunner): Promise<string[]> {
  const rows = await database.query<{ team: string }>(
    "SELECT team FROM drivers GROUP BY team ORDER BY min(car_number) ASC, team ASC",
  );
  return rows.map((row) => row.team);
}

/** Team position -> team name, for pre-filling the team form. */
export async function existingTeamPicks(
  database: SqlRunner,
  userId: number,
  raceId: number,
  session: SessionType,
): Promise<Map<number, string>> {
  const rows = await database.query<{ predicted_position: number; team: string }>(
    `SELECT predicted_position, team
       FROM team_predictions
      WHERE user_id = $1 AND race_id = $2 AND session_type = $3`,
    [userId, raceId, session],
  );
  return new Map(rows.map((row) => [row.predicted_position, row.team]));
}

function validateTeamPicks(picks: Map<number, string>): void {
  if (picks.size === 0) {
    throw new ValidationError("You must pick at least one team.");
  }
  const chosen = new Set<string>();
  for (const [position, team] of picks) {
    if (!isTeamPosition(position)) {
      throw new ValidationError(`Team places must be between 1 and ${MAX_TEAM_POSITION}.`);
    }
    const name = typeof team === "string" ? team.trim() : "";
    if (name.length === 0) {
      throw new ValidationError(`Choose a team for position ${position}.`);
    }
    if (chosen.has(name)) {
      throw new ValidationError("Each team can appear only once.");
    }
    chosen.add(name);
  }
}

/** Team picks are replaced as a whole, like the driver picks. */
export async function submitTeamPredictions(
  database: SqlDatabase,
  userId: number,
  raceId: number,
  session: SessionType,
  picks: Map<number, string>,
): Promise<void> {
  validateTeamPicks(picks);

  await database.transaction(async (tx) => {
    const race = await findRace(tx, raceId);
    if (!race) {
      throw new ValidationError("Race not found.");
    }
    if (race.status !== "OPEN") {
      throw new ValidationError("Predictions for this race are closed.");
    }
    if (!isPredictionWindowOpen(race, session)) {
      throw new ValidationError(
        session === "QUALIFYING"
          ? "Qualifying for this race has already started, so its predictions are closed."
          : "This race has already started, so its predictions are closed.",
      );
    }
    const knownTeams = new Set(await listTeams(tx));
    for (const team of picks.values()) {
      if (!knownTeams.has(team)) {
        throw new ValidationError("Unknown team selected.");
      }
    }

    await tx.query("DELETE FROM team_predictions WHERE user_id = $1 AND race_id = $2 AND session_type = $3", [
      userId,
      raceId,
      session,
    ]);
    const ordered = [...picks.entries()].sort((left, right) => left[0] - right[0]);
    for (const [position, team] of ordered) {
      await tx.query(
        `INSERT INTO team_predictions (user_id, race_id, session_type, predicted_position, team)
         VALUES ($1, $2, $3, $4, $5)`,
        [userId, raceId, session, position, team],
      );
    }
  });
}

export async function teamPredictionsForUserRace(
  database: SqlRunner,
  userId: number,
  raceId: number,
): Promise<TeamPredictionView[]> {
  const rows = await database.query<{
    session_type: SessionType;
    predicted_position: number;
    team: string;
    points_earned: number;
  }>(
    `SELECT session_type, predicted_position, team, points_earned
       FROM team_predictions
      WHERE user_id = $1 AND race_id = $2
      ORDER BY session_type ASC, predicted_position ASC`,
    [userId, raceId],
  );
  return rows.map((row) => ({
    sessionType: row.session_type,
    predictedPosition: row.predicted_position,
    team: row.team,
    pointsEarned: row.points_earned,
  }));
}

export async function teamPredictionsForRace(
  database: SqlRunner,
  raceId: number,
): Promise<TeamPredictionRow[]> {
  const rows = await database.query<{
    team_prediction_id: number;
    user_id: number;
    race_id: number;
    session_type: SessionType;
    predicted_position: number;
    team: string;
    points_earned: number;
  }>(
    `SELECT team_prediction_id, user_id, race_id, session_type, predicted_position, team, points_earned
       FROM team_predictions
      WHERE race_id = $1`,
    [raceId],
  );
  return rows.map((row) => ({
    teamPredictionId: row.team_prediction_id,
    userId: row.user_id,
    raceId: row.race_id,
    sessionType: row.session_type,
    predictedPosition: row.predicted_position,
    team: row.team,
    pointsEarned: row.points_earned,
  }));
}

/* ---------------------------------------------------------------- incidents */

export async function incidentsForRace(database: SqlRunner, raceId: number): Promise<IncidentRow[]> {
  const rows = await database.query<{
    race_id: number;
    driver_id: number;
    session_type: SessionType;
    kind: IncidentKind;
  }>(
    "SELECT race_id, driver_id, session_type, kind FROM driver_incidents WHERE race_id = $1",
    [raceId],
  );
  return rows.map((row) => ({
    raceId: row.race_id,
    driverId: row.driver_id,
    sessionType: row.session_type,
    kind: row.kind,
  }));
}

/** Driver id -> kinds of incident, for one session. */
export async function incidentsForSession(
  database: SqlRunner,
  raceId: number,
  session: SessionType,
): Promise<Map<number, IncidentKind[]>> {
  const rows = await database.query<{ driver_id: number; kind: IncidentKind }>(
    "SELECT driver_id, kind FROM driver_incidents WHERE race_id = $1 AND session_type = $2",
    [raceId, session],
  );
  const incidents = new Map<number, IncidentKind[]>();
  for (const row of rows) {
    const kinds = incidents.get(row.driver_id) ?? [];
    kinds.push(row.kind);
    incidents.set(row.driver_id, kinds);
  }
  return incidents;
}

/** Replaces every incident of one session, and returns how many were stored. */
export async function replaceIncidents(
  database: SqlDatabase,
  raceId: number,
  session: SessionType,
  incidents: Map<number, IncidentKind[]>,
): Promise<number> {
  const knownDrivers = new Set((await listDrivers(database)).map((driver) => driver.driverId));
  for (const [driverId, kinds] of incidents) {
    if (!knownDrivers.has(driverId)) {
      throw new ValidationError("Unknown driver selected.");
    }
    for (const kind of kinds) {
      if (!INCIDENT_KINDS.includes(kind)) {
        throw new ValidationError("Unknown kind of incident.");
      }
    }
  }

  return database.transaction(async (tx) => {
    await tx.query("DELETE FROM driver_incidents WHERE race_id = $1 AND session_type = $2", [raceId, session]);
    let saved = 0;
    for (const [driverId, kinds] of incidents) {
      for (const kind of new Set(kinds)) {
        await tx.query(
          `INSERT INTO driver_incidents (race_id, driver_id, session_type, kind)
           VALUES ($1, $2, $3, $4)`,
          [raceId, driverId, session, kind],
        );
        saved += 1;
      }
    }
    return saved;
  });
}

/* ------------------------------------------------------------------ results */

export async function resultsForRace(database: SqlRunner, raceId: number): Promise<ResultRow[]> {
  const rows = await database.query<{
    result_id: number;
    race_id: number;
    driver_id: number;
    session_type: SessionType;
    actual_position: number;
  }>(
    `SELECT result_id, race_id, driver_id, session_type, actual_position
       FROM official_results
      WHERE race_id = $1`,
    [raceId],
  );
  return rows.map((row) => ({
    resultId: row.result_id,
    raceId: row.race_id,
    driverId: row.driver_id,
    sessionType: row.session_type,
    actualPosition: row.actual_position,
  }));
}

/** Position -> driver id for one session of one race. */
export async function existingResults(
  database: SqlRunner,
  raceId: number,
  session: SessionType,
): Promise<Map<number, number>> {
  const rows = await database.query<{ actual_position: number; driver_id: number }>(
    "SELECT actual_position, driver_id FROM official_results WHERE race_id = $1 AND session_type = $2",
    [raceId, session],
  );
  return new Map(rows.map((row) => [row.actual_position, row.driver_id]));
}

/** Replaces the whole classification of one session. */
export async function replaceResults(
  database: SqlDatabase,
  raceId: number,
  session: SessionType,
  positions: Map<number, number>,
): Promise<number> {
  if (positions.size === 0) {
    throw new ValidationError("Fill in at least one position before saving.");
  }
  const chosen = new Set<number>();
  for (const [position, driverId] of positions) {
    if (!isPredictablePosition(position)) {
      throw new ValidationError(`Positions must be between 1 and ${MAX_POSITION}.`);
    }
    if (!Number.isInteger(driverId) || driverId <= 0) {
      throw new ValidationError(`Choose a driver for position ${position}.`);
    }
    if (chosen.has(driverId)) {
      throw new ValidationError("Each driver can appear only once.");
    }
    chosen.add(driverId);
  }

  return database.transaction(async (tx) => {
    await tx.query("DELETE FROM official_results WHERE race_id = $1 AND session_type = $2", [raceId, session]);
    const ordered = [...positions.entries()].sort((left, right) => left[0] - right[0]);
    for (const [position, driverId] of ordered) {
      await tx.query(
        `INSERT INTO official_results (race_id, driver_id, session_type, actual_position)
         VALUES ($1, $2, $3, $4)`,
        [raceId, driverId, session, position],
      );
    }
    return ordered.length;
  });
}
