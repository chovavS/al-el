import type { SqlDatabase, SqlRunner } from "../sql";
import { penaltyPoints, pointsFor, teamRanking } from "../scoring";
import { ValidationError } from "../validation";
import {
  incidentsForRace,
  predictionsForRace,
  resultsForRace,
  teamPredictionsForRace,
} from "./entries";
import { listDrivers } from "./drivers";

export interface ScoringReport {
  raceId: number;
  scoredPredictions: number;
  scoredTeamPredictions: number;
  awardedPoints: number;
  deductedPoints: number;
}

/**
 * Turns official results into player points. The whole run is one transaction:
 * either every prediction of the race is re-scored and every total updated, or
 * the database stays untouched. Re-running it only adds the difference.
 *
 * A driver pick earns points from its position and loses points for every
 * collision or steward penalty that driver had. A team pick is scored against
 * the constructor order, which is read from the best car of each team.
 */
export async function scoreRace(database: SqlDatabase, raceId: number): Promise<ScoringReport> {
  return database.transaction(async (tx) => {
    const results = await resultsForRace(tx, raceId);
    if (results.length === 0) {
      throw new ValidationError("Enter the official results before scoring the race.");
    }
    const actualByDriver = new Map<string, number>(
      results.map((result) => [`${result.sessionType}|${result.driverId}`, result.actualPosition]),
    );

    const incidents = await incidentsForRace(tx, raceId);
    const kindsByDriver = new Map<string, string[]>();
    for (const incident of incidents) {
      const key = `${incident.sessionType}|${incident.driverId}`;
      const kinds = kindsByDriver.get(key) ?? [];
      kinds.push(incident.kind);
      kindsByDriver.set(key, kinds);
    }

    const drivers = await listDrivers(tx);
    const teamOfDriver = new Map(drivers.map((driver) => [driver.driverId, driver.team] as const));
    const teamOrder = new Map<string, Map<string, number>>();
    for (const session of ["QUALIFYING", "RACE"] as const) {
      teamOrder.set(
        session,
        teamRanking(
          teamOfDriver,
          results.filter((result) => result.sessionType === session),
        ),
      );
    }

    let awardedPoints = 0;
    let deductedPoints = 0;

    const predictions = await predictionsForRace(tx, raceId);
    for (const prediction of predictions) {
      const key = `${prediction.sessionType}|${prediction.driverId}`;
      const actualPosition = actualByDriver.get(key);
      const base = actualPosition === undefined ? 0 : pointsFor(prediction.predictedPosition, actualPosition);
      const penalty = penaltyPoints((kindsByDriver.get(key) ?? []) as Array<"COLLISION" | "PENALTY">);
      const points = base - penalty;

      await tx.query("UPDATE predictions SET points_earned = $2, penalty_points = $3 WHERE prediction_id = $1", [
        prediction.predictionId,
        points,
        penalty,
      ]);
      const delta = points - prediction.pointsEarned;
      if (delta !== 0) {
        await tx.query("UPDATE users SET total_points = total_points + $2 WHERE user_id = $1", [
          prediction.userId,
          delta,
        ]);
      }
      awardedPoints += points;
      deductedPoints += penalty;
    }

    const teamPicks = await teamPredictionsForRace(tx, raceId);
    for (const pick of teamPicks) {
      const actualPosition = teamOrder.get(pick.sessionType)?.get(pick.team);
      const points = actualPosition === undefined ? 0 : pointsFor(pick.predictedPosition, actualPosition);
      await tx.query("UPDATE team_predictions SET points_earned = $2 WHERE team_prediction_id = $1", [
        pick.teamPredictionId,
        points,
      ]);
      const delta = points - pick.pointsEarned;
      if (delta !== 0) {
        await tx.query("UPDATE users SET total_points = total_points + $2 WHERE user_id = $1", [
          pick.userId,
          delta,
        ]);
      }
      awardedPoints += points;
    }

    return {
      raceId,
      scoredPredictions: predictions.length,
      scoredTeamPredictions: teamPicks.length,
      awardedPoints,
      deductedPoints,
    };
  });
}

export async function countPredictions(database: SqlRunner): Promise<number> {
  const rows = await database.query<{ count: number }>("SELECT count(*)::int AS count FROM predictions");
  return rows[0].count;
}

export async function countResults(database: SqlRunner): Promise<number> {
  const rows = await database.query<{ count: number }>("SELECT count(*)::int AS count FROM official_results");
  return rows[0].count;
}
