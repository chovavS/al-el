import type { SqlDatabase, SqlRunner } from "../sql";
import { pointsFor } from "../scoring";
import { ValidationError } from "../validation";
import { predictionsForRace, resultsForRace } from "./entries";

export interface ScoringReport {
  raceId: number;
  scoredPredictions: number;
  awardedPoints: number;
}

/**
 * Turns official results into player points. The whole run is one transaction:
 * either every prediction of the race is re-scored and every total updated, or
 * the database stays untouched. Re-running it only adds the difference.
 */
export async function scoreRace(database: SqlDatabase, raceId: number): Promise<ScoringReport> {
  return database.transaction(async (tx) => {
    const results = await resultsForRace(tx, raceId);
    if (results.length === 0) {
      throw new ValidationError("Enter the official results before scoring the race.");
    }
    const actualByDriver = new Map(
      results.map((result) => [`${result.sessionType}|${result.driverId}`, result.actualPosition] as const),
    );

    const predictions = await predictionsForRace(tx, raceId);
    let awardedPoints = 0;
    for (const prediction of predictions) {
      const actualPosition = actualByDriver.get(`${prediction.sessionType}|${prediction.driverId}`);
      const points = actualPosition === undefined ? 0 : pointsFor(prediction.predictedPosition, actualPosition);

      await tx.query("UPDATE predictions SET points_earned = $2 WHERE prediction_id = $1", [
        prediction.predictionId,
        points,
      ]);
      await tx.query("UPDATE users SET total_points = total_points + $2 WHERE user_id = $1", [
        prediction.userId,
        points - prediction.pointsEarned,
      ]);
      awardedPoints += points;
    }
    return { raceId, scoredPredictions: predictions.length, awardedPoints };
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
