import type { SessionType } from "./types";

/**
 * Reads one session's classification from the free Jolpica F1 API (the Ergast
 * successor) so an admin does not retype results by hand.
 */
const BASE_URL = process.env.F1_API_BASE_URL ?? "https://api.jolpi.ca/ergast/f1";
const TIMEOUT_MS = 15_000;

export interface ApiSessionResult {
  position: number;
  driverName: string;
}

interface ErgastDriver {
  givenName?: string;
  familyName?: string;
}

interface ErgastEntry {
  position?: string;
  Driver?: ErgastDriver;
}

interface ErgastResponse {
  MRData?: {
    RaceTable?: {
      Races?: Array<{ QualifyingResults?: ErgastEntry[]; Results?: ErgastEntry[] }>;
    };
  };
}

/** Diacritics and spacing must not decide whether a driver is recognised. */
export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export interface ApiRound {
  round: number;
  raceName: string;
  circuitName: string;
}

interface ErgastScheduleRace {
  round?: string;
  raceName?: string;
  Circuit?: { circuitName?: string };
}

interface ErgastScheduleResponse {
  MRData?: { RaceTable?: { Races?: ErgastScheduleRace[] } };
}

/** The calendar the API publishes for a season, one entry per round. */
export async function fetchSeasonSchedule(season: number): Promise<ApiRound[]> {
  const url = `${BASE_URL}/${season}/?format=json`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`The F1 API answered ${response.status} for the ${season} schedule.`);
  }

  const payload = (await response.json()) as ErgastScheduleResponse;
  const races = payload.MRData?.RaceTable?.Races ?? [];
  const rounds: ApiRound[] = [];
  for (const race of races) {
    const round = Number(race.round);
    const raceName = (race.raceName ?? "").trim();
    const circuitName = (race.Circuit?.circuitName ?? "").trim();
    if (!Number.isInteger(round) || round <= 0 || circuitName.length === 0) {
      continue;
    }
    rounds.push({ round, raceName, circuitName });
  }

  if (rounds.length === 0) {
    throw new Error(`The F1 API has no ${season} calendar.`);
  }
  return rounds;
}

function significantTokens(name: string): string[] {
  return normalizeName(name)
    .split(" ")
    .filter((token) => token.length > 2);
}

/** Words every circuit name may carry, so they alone never identify a track. */
const GENERIC_TOKENS = new Set([
  "circuit",
  "autodromo",
  "autodrome",
  "international",
  "grand",
  "prix",
  "street",
  "raceway",
  "speedway",
  "motorsport",
  "park",
]);

function identifiesTrack(token: string): boolean {
  return !GENERIC_TOKENS.has(token);
}

/**
 * Finds the round a track belongs to. The API and the seed do not always spell
 * a circuit the same way (“Circuit Zandvoort” against “Circuit Park
 * Zandvoort”, “Monza” against “Autodromo Nazionale di Monza”), so the names are
 * compared by their significant words instead of character for character.
 */
export function matchRound(schedule: ApiRound[], trackName: string): ApiRound | null {
  const wanted = significantTokens(trackName);
  if (wanted.length === 0) {
    return null;
  }

  let best: { round: ApiRound; score: number } | null = null;
  for (const candidate of schedule) {
    const actual = significantTokens(candidate.circuitName);
    const shared = wanted.filter((token) => actual.includes(token));
    // A shared "Circuit" or "Grand Prix" is not enough to say these are the same track.
    if (shared.length === 0 || !shared.some(identifiesTrack)) {
      continue;
    }
    const contains = normalizeName(candidate.circuitName).includes(normalizeName(trackName));
    const score = shared.filter(identifiesTrack).length * 2 + (contains ? 3 : 0);
    if (!best || score > best.score) {
      best = { round: candidate, score };
    }
  }
  return best ? best.round : null;
}

export async function fetchSessionResults(
  season: number,
  round: number,
  session: SessionType,
): Promise<ApiSessionResult[]> {
  const endpoint = session === "QUALIFYING" ? "qualifying" : "results";
  const url = `${BASE_URL}/${season}/${round}/${endpoint}.json`;

  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`The F1 API answered ${response.status} for round ${round}.`);
  }

  const payload = (await response.json()) as ErgastResponse;
  const race = payload.MRData?.RaceTable?.Races?.[0];
  const entries = (session === "QUALIFYING" ? race?.QualifyingResults : race?.Results) ?? [];
  if (entries.length === 0) {
    throw new Error(`The F1 API has no ${endpoint} results for ${season} round ${round}.`);
  }

  const results: ApiSessionResult[] = [];
  for (const entry of entries) {
    const position = Number(entry.position);
    const driverName = [entry.Driver?.givenName, entry.Driver?.familyName].filter(Boolean).join(" ").trim();
    if (!Number.isInteger(position) || position <= 0 || driverName.length === 0) {
      continue;
    }
    results.push({ position, driverName });
  }
  return results;
}
