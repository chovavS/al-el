import type { SqlDatabase, SqlRunner } from "../sql";
import type { Race, RaceStatus } from "../types";
import { RACE_STATUSES } from "../types";
import { requireText, ValidationError } from "../validation";

interface RaceRow {
  race_id: number;
  track_name: string;
  qualifying_date: Date;
  race_date: Date;
  status: RaceStatus;
}

function toRace(row: RaceRow): Race {
  return {
    raceId: row.race_id,
    trackName: row.track_name,
    qualifyingDate: new Date(row.qualifying_date),
    raceDate: new Date(row.race_date),
    status: row.status,
  };
}

const RACE_COLUMNS = "race_id, track_name, qualifying_date, race_date, status";

export async function listRaces(database: SqlRunner): Promise<Race[]> {
  const rows = await database.query<RaceRow>(
    `SELECT ${RACE_COLUMNS} FROM races ORDER BY race_date ASC, race_id ASC`,
  );
  return rows.map(toRace);
}

export async function findRace(database: SqlRunner, raceId: number): Promise<Race | null> {
  const rows = await database.query<RaceRow>(`SELECT ${RACE_COLUMNS} FROM races WHERE race_id = $1`, [raceId]);
  return rows[0] ? toRace(rows[0]) : null;
}

/**
 * The race the dashboard offers first: the soonest one that still accepts
 * predictions. A race whose race date has passed is never offered, even if it
 * is still marked OPEN.
 */
export async function nextOpenRace(database: SqlRunner, now: Date = new Date()): Promise<Race | null> {
  const rows = await database.query<RaceRow>(
    `SELECT ${RACE_COLUMNS}
       FROM races
      WHERE status = 'OPEN' AND race_date > $1
      ORDER BY race_date ASC, race_id ASC
      LIMIT 1`,
    [now.toISOString()],
  );
  return rows[0] ? toRace(rows[0]) : null;
}

/** Parses "2026-03-06T15:00" from a datetime-local field as UTC. */
export function parseRaceDate(value: unknown, field: string): Date {
  const text = typeof value === "string" ? value.trim() : "";
  const withSeconds = text.length === 16 ? `${text}:00Z` : `${text}Z`;
  const date = new Date(withSeconds);
  if (Number.isNaN(date.getTime())) {
    throw new ValidationError(`Enter a valid ${field}.`);
  }
  return date;
}

export function parseStatus(value: unknown): RaceStatus {
  const text = typeof value === "string" ? value.trim().toUpperCase() : "";
  const status = RACE_STATUSES.find((candidate) => candidate === text);
  if (!status) {
    throw new ValidationError("Choose a valid race status.");
  }
  return status;
}

interface RaceInput {
  trackName: unknown;
  qualifyingDate: unknown;
  raceDate: unknown;
  status: unknown;
}

interface RaceValues {
  trackName: string;
  qualifyingDate: Date;
  raceDate: Date;
  status: RaceStatus;
}

function readInput(input: RaceInput): RaceValues {
  const trackName = requireText(input.trackName, "Track name", 2, 120);
  const qualifyingDate = parseRaceDate(input.qualifyingDate, "qualifying date and time");
  const raceDate = parseRaceDate(input.raceDate, "race date and time");
  const status = parseStatus(input.status);
  if (raceDate.getTime() < qualifyingDate.getTime()) {
    throw new ValidationError("The race cannot start before qualifying.");
  }
  return { trackName, qualifyingDate, raceDate, status };
}

export async function createRace(database: SqlRunner, input: RaceInput): Promise<number> {
  const race = readInput(input);
  const rows = await database.query<{ race_id: number }>(
    `INSERT INTO races (track_name, qualifying_date, race_date, status)
     VALUES ($1, $2, $3, $4)
     RETURNING race_id`,
    [race.trackName, race.qualifyingDate.toISOString(), race.raceDate.toISOString(), race.status],
  );
  return rows[0].race_id;
}

export async function updateRace(database: SqlRunner, raceId: number, input: RaceInput): Promise<void> {
  const race = readInput(input);
  const rows = await database.query(
    `UPDATE races
        SET track_name = $2, qualifying_date = $3, race_date = $4, status = $5
      WHERE race_id = $1
      RETURNING race_id`,
    [raceId, race.trackName, race.qualifyingDate.toISOString(), race.raceDate.toISOString(), race.status],
  );
  if (rows.length === 0) {
    throw new ValidationError("That race no longer exists.");
  }
}

export async function setRaceStatus(database: SqlRunner, raceId: number, status: RaceStatus): Promise<void> {
  const rows = await database.query("UPDATE races SET status = $2 WHERE race_id = $1 RETURNING race_id", [
    raceId,
    status,
  ]);
  if (rows.length === 0) {
    throw new ValidationError("That race no longer exists.");
  }
}

/**
 * Deletes the race together with everything that points at it, in one
 * transaction: a failure halfway leaves the database untouched.
 */
export async function deleteRace(database: SqlDatabase, raceId: number): Promise<void> {
  await database.transaction(async (tx) => {
    const existing = await tx.query("SELECT race_id FROM races WHERE race_id = $1", [raceId]);
    if (existing.length === 0) {
      throw new ValidationError("That race no longer exists.");
    }
    await tx.query("DELETE FROM predictions WHERE race_id = $1", [raceId]);
    await tx.query("DELETE FROM official_results WHERE race_id = $1", [raceId]);
    await tx.query("DELETE FROM races WHERE race_id = $1", [raceId]);
    await recalculateAllTotals(tx);
  });
}

/** Total points are always the sum of the predictions, never a drifting counter. */
export async function recalculateAllTotals(database: SqlRunner): Promise<void> {
  await database.query(
    `UPDATE users u
        SET total_points = coalesce((
              SELECT sum(p.points_earned) FROM predictions p WHERE p.user_id = u.user_id
            ), 0)`,
  );
}

export async function countRaces(database: SqlRunner): Promise<number> {
  const rows = await database.query<{ count: number }>("SELECT count(*)::int AS count FROM races");
  return rows[0].count;
}
