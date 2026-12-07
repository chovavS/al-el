"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createDriver, deleteDriver, listDrivers, updateDriver } from "@/lib/data/drivers";
import { replaceResults } from "@/lib/data/entries";
import { scoreRace } from "@/lib/data/scoring-run";
import { createRace, deleteRace, findRace, parseStatus, setRaceStatus, updateRace } from "@/lib/data/races";
import { db } from "@/lib/db";
import { fetchSeasonSchedule, fetchSessionResults, matchRound, normalizeName } from "@/lib/f1api";
import { MAX_POSITION } from "@/lib/scoring";
import type { SessionType } from "@/lib/types";
import { messageOf, requireId, requireInt, ValidationError } from "@/lib/validation";

function parseSession(value: unknown): SessionType {
  return value === "RACE" ? "RACE" : "QUALIFYING";
}

/** Adds a query parameter to a path that may already carry one. */
function withParam(path: string, key: string, value: string): string {
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${key}=${encodeURIComponent(value)}`;
}

function flash(path: string, message: string): string {
  return withParam(path, "message", message);
}

function failure(path: string, cause: unknown): string {
  return withParam(path, "error", messageOf(cause));
}

/* ------------------------------------------------------------------ drivers */

export async function saveDriverAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const rawId = String(formData.get("driverId") ?? "").trim();
  let destination: string;
  try {
    const input = {
      fullName: formData.get("fullName"),
      team: formData.get("team"),
      carNumber: formData.get("carNumber"),
      imageUrl: formData.get("imageUrl"),
    };
    if (rawId.length === 0) {
      await createDriver(db, input);
      destination = flash("/admin/drivers", "Driver added.");
    } else {
      await updateDriver(db, requireId(rawId, "driver"), input);
      destination = flash("/admin/drivers", "Driver updated.");
    }
  } catch (cause) {
    destination = failure("/admin/drivers", cause);
  }
  revalidatePath("/admin/drivers");
  redirect(destination);
}

export async function deleteDriverAction(formData: FormData): Promise<void> {
  await requireAdmin();
  let destination: string;
  try {
    await deleteDriver(db, requireId(formData.get("driverId"), "driver"));
    destination = flash("/admin/drivers", "Driver deleted.");
  } catch (cause) {
    destination = failure("/admin/drivers", cause);
  }
  revalidatePath("/admin/drivers");
  redirect(destination);
}

/* -------------------------------------------------------------------- races */

export async function saveRaceAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const rawId = String(formData.get("raceId") ?? "").trim();
  const input = {
    trackName: formData.get("trackName"),
    qualifyingDate: formData.get("qualifyingDate"),
    raceDate: formData.get("raceDate"),
    status: formData.get("status"),
  };
  let destination: string;
  try {
    if (rawId.length === 0) {
      await createRace(db, input);
      destination = flash("/admin/races", "Race added.");
    } else {
      await updateRace(db, requireId(rawId, "race"), input);
      destination = flash("/admin/races", "Race updated.");
    }
  } catch (cause) {
    destination = failure("/admin/races", cause);
  }
  revalidatePath("/admin/races");
  redirect(destination);
}

export async function setRaceStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();
  let destination: string;
  try {
    await setRaceStatus(db, requireId(formData.get("raceId"), "race"), parseStatus(formData.get("status")));
    destination = flash("/admin/races", "Status changed.");
  } catch (cause) {
    destination = failure("/admin/races", cause);
  }
  revalidatePath("/admin/races");
  redirect(destination);
}

export async function deleteRaceAction(formData: FormData): Promise<void> {
  await requireAdmin();
  let destination: string;
  try {
    await deleteRace(db, requireId(formData.get("raceId"), "race"));
    destination = flash("/admin/races", "Race, its predictions and its results were deleted.");
  } catch (cause) {
    destination = failure("/admin/races", cause);
  }
  revalidatePath("/admin/races");
  redirect(destination);
}

/* ------------------------------------------------------------------ results */

export async function saveResultsAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const raceId = requireId(formData.get("raceId"), "race");
  const session = parseSession(formData.get("session"));
  const positions = new Map<number, number>();
  for (let position = 1; position <= MAX_POSITION; position += 1) {
    const raw = formData.get(`position_${position}`);
    const text = typeof raw === "string" ? raw.trim() : "";
    if (text.length > 0) {
      positions.set(position, Number(text));
    }
  }

  let destination: string;
  try {
    const saved = await replaceResults(db, raceId, session, positions);
    destination = flash(`/admin/results?raceId=${raceId}`, `${saved} positions saved.`);
  } catch (cause) {
    destination = failure(`/admin/results?raceId=${raceId}`, cause);
  }
  revalidatePath("/admin/results");
  redirect(destination);
}

export async function scoreRaceAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const raceId = requireId(formData.get("raceId"), "race");
  let destination: string;
  try {
    const report = await scoreRace(db, raceId);
    destination = flash(
      `/admin/results?raceId=${raceId}`,
      `Scored ${report.scoredPredictions} predictions, ${report.awardedPoints} points awarded.`,
    );
  } catch (cause) {
    destination = failure(`/admin/results?raceId=${raceId}`, cause);
  }
  revalidatePath("/leaderboard");
  redirect(destination);
}

/* ------------------------------------------------------------------- import */

export async function importResultsAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const raceId = requireId(formData.get("raceId"), "race");
  const session = parseSession(formData.get("session"));
  const target = `/admin/results?raceId=${raceId}`;

  let destination: string;
  try {
    const season = requireInt(formData.get("season"), "Season", 1950, 2100);
    const race = await findRace(db, raceId);
    if (!race) {
      throw new ValidationError("That race no longer exists.");
    }

    // The API's calendar says which round this circuit is, so a mismatched
    // round number can no longer overwrite the wrong race's results.
    const schedule = await fetchSeasonSchedule(season);
    const listed = matchRound(schedule, race.trackName);
    if (!listed) {
      throw new ValidationError(
        `The F1 API calendar for ${season} has no circuit matching "${race.trackName}". Check the track name on the races page.`,
      );
    }
    const roundText = String(formData.get("round") ?? "").trim();
    if (roundText.length > 0) {
      const chosen = requireInt(roundText, "Round", 1, 40);
      if (chosen !== listed.round) {
        const other = schedule.find((entry) => entry.round === chosen);
        throw new ValidationError(
          `Round ${chosen} of ${season} is ${other?.raceName ?? "a different race"}, but "${race.trackName}" is round ${listed.round} (${listed.raceName}). Clear the round field to use ${listed.round}.`,
        );
      }
    }
    const round = listed.round;
    const apiResults = await fetchSessionResults(season, round, session);

    const byName = new Map((await listDrivers(db)).map((driver) => [normalizeName(driver.fullName), driver.driverId]));
    const positions = new Map<number, number>();
    const unmatched: string[] = [];
    for (const result of apiResults) {
      if (result.position < 1 || result.position > MAX_POSITION) {
        continue;
      }
      const driverId = byName.get(normalizeName(result.driverName));
      if (driverId === undefined) {
        unmatched.push(result.driverName);
        continue;
      }
      positions.set(result.position, driverId);
    }
    if (positions.size === 0) {
      throw new ValidationError("None of the drivers returned by the API exist here. Import the roster first.");
    }
    await replaceResults(db, raceId, session, positions);
    destination = flash(
      target,
      `${positions.size} results imported from ${season} round ${round} (${listed.raceName}).` +
        (unmatched.length > 0 ? ` Not matched: ${unmatched.join(", ")}.` : ""),
    );
  } catch (cause) {
    destination = failure(target, cause);
  }
  revalidatePath("/admin/results");
  redirect(destination);
}
