import { translator, type Locale } from "./i18n";
import type { IncidentKind, RaceStatus, SessionType } from "./types";

/** The point table of the league, in one place. */
export const MIN_POSITION = 1;
export const MAX_POSITION = 10;

const EXACT_HIT_POINTS = 10;
const ONE_OFF_POINTS = 5;
const TWO_OFF_POINTS = 2;
const MISS_POINTS = 0;

/** Team picks are about the podium only. */
export const MAX_TEAM_POSITION = 3;

/** Points taken off a pick when the driver you chose was in an incident. */
export const COLLISION_PENALTY = 5;
export const STEWARD_PENALTY = 3;

export function isPredictablePosition(position: number): boolean {
  return Number.isInteger(position) && position >= MIN_POSITION && position <= MAX_POSITION;
}

/** Points for guessing `predictedPosition` when the driver actually finished at `actualPosition`. */
export function pointsFor(predictedPosition: number, actualPosition: number): number {
  if (!isPredictablePosition(predictedPosition) || !isPredictablePosition(actualPosition)) {
    return MISS_POINTS;
  }
  const distance = Math.abs(predictedPosition - actualPosition);
  if (distance === 0) return EXACT_HIT_POINTS;
  if (distance === 1) return ONE_OFF_POINTS;
  if (distance === 2) return TWO_OFF_POINTS;
  return MISS_POINTS;
}

export const POSITIONS: number[] = Array.from(
  { length: MAX_POSITION - MIN_POSITION + 1 },
  (_, index) => MIN_POSITION + index,
);

export const TEAM_POSITIONS: number[] = Array.from(
  { length: MAX_TEAM_POSITION },
  (_, index) => MIN_POSITION + index,
);

export function isTeamPosition(position: number): boolean {
  return Number.isInteger(position) && position >= MIN_POSITION && position <= MAX_TEAM_POSITION;
}

/** How many points come off a pick, for every incident of that driver. */
export function penaltyPoints(kinds: readonly IncidentKind[]): number {
  let total = 0;
  for (const kind of kinds) {
    if (kind === "COLLISION") total += COLLISION_PENALTY;
    else if (kind === "PENALTY") total += STEWARD_PENALTY;
  }
  return total;
}

/**
 * The constructor order of one session. A team's place comes from its best
 * car, which is how a race is read anyway, so no extra table is needed.
 * Teams with no car in the results are not in the map.
 */
export function teamRanking(
  teamOfDriver: Map<number, string>,
  results: Array<{ driverId: number; actualPosition: number }>,
): Map<string, number> {
  const bestByTeam = new Map<string, number>();
  for (const result of results) {
    const team = teamOfDriver.get(result.driverId);
    if (team === undefined) {
      continue;
    }
    const best = bestByTeam.get(team);
    if (best === undefined || result.actualPosition < best) {
      bestByTeam.set(team, result.actualPosition);
    }
  }
  const ordered = [...bestByTeam.entries()].sort((left, right) => left[1] - right[1]);
  return new Map(ordered.map(([team], index) => [team, index + 1]));
}

export function sessionLabel(session: SessionType, locale: Locale = "en"): string {
  return translator(locale)(session === "QUALIFYING" ? "session.QUALIFYING" : "session.RACE");
}

export function statusLabel(status: RaceStatus, locale: Locale = "en"): string {
  return translator(locale)(`status.${status}` as "status.OPEN" | "status.CLOSED" | "status.FINISHED");
}

export function isOpenForPredictions(status: RaceStatus): boolean {
  return status === "OPEN";
}

/**
 * Predictions close when the session they are about starts. The status alone is
 * not enough: a race that has already run must stay unpredicted even if an
 * admin has not flipped it to CLOSED yet.
 */
export function isPredictionWindowOpen(
  race: { qualifyingDate: Date; raceDate: Date },
  session: SessionType,
  now: Date = new Date(),
): boolean {
  const deadline = session === "QUALIFYING" ? race.qualifyingDate : race.raceDate;
  return deadline.getTime() > now.getTime();
}
