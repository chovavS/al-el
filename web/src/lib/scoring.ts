import { translator, type Locale } from "./i18n";
import type { RaceStatus, SessionType } from "./types";

/** The point table of the league, in one place. */
export const MIN_POSITION = 1;
export const MAX_POSITION = 10;

const EXACT_HIT_POINTS = 10;
const ONE_OFF_POINTS = 5;
const TWO_OFF_POINTS = 2;
const MISS_POINTS = 0;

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
