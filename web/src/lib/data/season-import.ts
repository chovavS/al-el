import type { ApiCalendarRound, ApiDriver } from "../f1api";
import { matchRound, normalizeName } from "../f1api";
import type { SqlDatabase } from "../sql";

/**
 * Imports one season from the F1 API: the calendar and the driver roster.
 * Everything runs in one transaction, so a failure leaves the data untouched.
 * Races and drivers that already exist are updated, never duplicated, and a
 * race keeps its status because only the admin decides when a window opens.
 */
export interface SeasonImportReport {
  racesAdded: number;
  racesUpdated: number;
  driversAdded: number;
  driversUpdated: number;
}

/** Words that describe any team, so they never identify one on their own. */
const TEAM_NOISE = new Set(["f1", "team", "racing", "formula", "one"]);

function teamTokens(name: string): string[] {
  return normalizeName(name)
    .split(" ")
    .filter((token) => token.length > 0 && !TEAM_NOISE.has(token));
}

/**
 * The API and the roster do not always spell a team the same way (“Red Bull”
 * against “Red Bull Racing”, “Alpine F1 Team” against “Alpine”). When the
 * words clearly name the same team, the spelling already in use wins, so team
 * picks that were already made keep matching.
 */
function matchingTeam(apiName: string, storedTeams: string[], exact: Map<string, string>): string {
  const wanted = apiName.trim();
  if (wanted.length === 0) {
    return "";
  }
  const known = exact.get(normalizeName(wanted));
  if (known) {
    return known;
  }
  const wantedTokens = teamTokens(wanted);
  if (wantedTokens.length === 0) {
    return wanted;
  }
  for (const stored of storedTeams) {
    const tokens = teamTokens(stored);
    if (tokens.length === 0) {
      continue;
    }
    const sameWords =
      wantedTokens.every((token) => tokens.includes(token)) || tokens.every((token) => wantedTokens.includes(token));
    if (sameWords) {
      return stored;
    }
  }
  return wanted;
}

export async function importSeason(
  database: SqlDatabase,
  rounds: ApiCalendarRound[],
  drivers: ApiDriver[],
): Promise<SeasonImportReport> {
  return database.transaction(async (tx) => {
    let racesAdded = 0;
    let racesUpdated = 0;

    const existingRaces = await tx.query<{ race_id: number; track_name: string }>(
      "SELECT race_id, track_name FROM races",
    );
    // A round that already has a race, matched by the words of its circuit.
    const raceByRound = new Map<number, number>();
    for (const race of existingRaces) {
      const listed = matchRound(rounds, race.track_name);
      if (listed && !raceByRound.has(listed.round)) {
        raceByRound.set(listed.round, race.race_id);
      }
    }

    for (const round of rounds) {
      const existingId = raceByRound.get(round.round);
      if (existingId === undefined) {
        await tx.query(
          "INSERT INTO races (track_name, qualifying_date, race_date, status) VALUES ($1, $2, $3, 'OPEN')",
          [round.circuitName, round.qualifyingDate.toISOString(), round.raceDate.toISOString()],
        );
        racesAdded += 1;
      } else {
        await tx.query("UPDATE races SET qualifying_date = $2, race_date = $3 WHERE race_id = $1", [
          existingId,
          round.qualifyingDate.toISOString(),
          round.raceDate.toISOString(),
        ]);
        racesUpdated += 1;
      }
    }

    let driversAdded = 0;
    let driversUpdated = 0;

    const existingDrivers = await tx.query<{ driver_id: number; full_name: string; team: string }>(
      "SELECT driver_id, full_name, team FROM drivers",
    );
    const driverByName = new Map(existingDrivers.map((driver) => [normalizeName(driver.full_name), driver.driver_id]));
    const storedTeams = [...new Set(existingDrivers.map((driver) => driver.team))];
    const exactTeams = new Map(storedTeams.map((team) => [normalizeName(team), team]));

    for (const driver of drivers) {
      const fullName = driver.fullName.trim();
      const team = matchingTeam(driver.team, storedTeams, exactTeams);
      if (
        fullName.length === 0 ||
        team.length === 0 ||
        !Number.isInteger(driver.carNumber) ||
        driver.carNumber < 1 ||
        driver.carNumber > 99
      ) {
        continue;
      }
      const existingId = driverByName.get(normalizeName(fullName));
      if (existingId === undefined) {
        await tx.query("INSERT INTO drivers (full_name, team, car_number, image_url) VALUES ($1, $2, $3, NULL)", [
          fullName,
          team,
          driver.carNumber,
        ]);
        driversAdded += 1;
      } else {
        await tx.query("UPDATE drivers SET team = $2, car_number = $3 WHERE driver_id = $1", [
          existingId,
          team,
          driver.carNumber,
        ]);
        driversUpdated += 1;
      }
    }

    return { racesAdded, racesUpdated, driversAdded, driversUpdated };
  });
}
