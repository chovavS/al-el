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
