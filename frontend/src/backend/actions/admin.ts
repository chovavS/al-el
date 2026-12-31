"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/backend/auth";
import { setUserAdmin, setUserPoints } from "@/backend/data/accounts";
import { createDriver, deleteDriver, listDrivers, updateDriver } from "@/backend/data/drivers";
import { replaceIncidents, replaceResults } from "@/backend/data/entries";
import { scoreRace } from "@/backend/data/scoring-run";
import { importSeason } from "@/backend/data/season-import";
import { createRace, deleteRace, findRace, parseStatus, setRaceStatus, updateRace } from "@/backend/data/races";
import { db } from "@/backend/db";
import {
  fetchSeasonCalendar,
  fetchSeasonDrivers,
  fetchSeasonSchedule,
  fetchSessionResults,
  matchRound,
  normalizeName,
  type ApiDriver,
} from "@/backend/f1api";
import { translator } from "@/backend/i18n";
import { readLocale } from "@/backend/locale";
import { MAX_POSITION } from "@/backend/scoring";
import type { IncidentKind, SessionType } from "@/backend/types";
import { messageOf, requireId, requireInt, ValidationError } from "@/backend/validation";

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
  const t = translator(await readLocale());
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
      destination = flash("/admin/drivers", t("adminDrivers.added"));
    } else {
      await updateDriver(db, requireId(rawId, "driver"), input);
      destination = flash("/admin/drivers", t("adminDrivers.updated"));
    }
  } catch (cause) {
    destination = failure("/admin/drivers", cause);
  }
  revalidatePath("/admin/drivers");
  redirect(destination);
}

export async function deleteDriverAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const t = translator(await readLocale());
  let destination: string;
  try {
    await deleteDriver(db, requireId(formData.get("driverId"), "driver"));
    destination = flash("/admin/drivers", t("adminDrivers.deleted"));
  } catch (cause) {
    destination = failure("/admin/drivers", cause);
  }
  revalidatePath("/admin/drivers");
  redirect(destination);
}

/* -------------------------------------------------------------------- races */

export async function saveRaceAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const t = translator(await readLocale());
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
      destination = flash("/admin/races", t("adminRaces.added"));
    } else {
      await updateRace(db, requireId(rawId, "race"), input);
      destination = flash("/admin/races", t("adminRaces.updated"));
    }
  } catch (cause) {
    destination = failure("/admin/races", cause);
  }
  revalidatePath("/admin/races");
  redirect(destination);
}

export async function setRaceStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const t = translator(await readLocale());
  let destination: string;
  try {
    await setRaceStatus(db, requireId(formData.get("raceId"), "race"), parseStatus(formData.get("status")));
    destination = flash("/admin/races", t("adminRaces.statusChanged"));
  } catch (cause) {
    destination = failure("/admin/races", cause);
  }
  revalidatePath("/admin/races");
  redirect(destination);
}

export async function deleteRaceAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const t = translator(await readLocale());
  let destination: string;
  try {
    await deleteRace(db, requireId(formData.get("raceId"), "race"));
    destination = flash("/admin/races", t("adminRaces.deleted"));
  } catch (cause) {
    destination = failure("/admin/races", cause);
  }
  revalidatePath("/admin/races");
  redirect(destination);
}

/* -------------------------------------------------------------------- users */

/** Lets an administrator correct a player's total by hand. */
export async function saveUserPointsAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const t = translator(await readLocale());
  let destination: string;
  try {
    const userId = requireId(formData.get("userId"), "user");
    const points = requireInt(formData.get("totalPoints"), "Points", 0, 1_000_000);
    await setUserPoints(db, userId, points);
    destination = flash("/admin/users", t("adminUsers.saved", { points }));
  } catch (cause) {
    destination = failure("/admin/users", cause);
  }
  revalidatePath("/admin/users");
  revalidatePath("/players");
  revalidatePath("/leaderboard");
  redirect(destination);
}

/** An administrator promotes a player or returns them to a player. */
export async function saveUserRoleAction(formData: FormData): Promise<void> {
  const actor = await requireAdmin();
  const t = translator(await readLocale());
  let destination: string;
  try {
    const userId = requireId(formData.get("userId"), "user");
    const isAdmin = formData.get("isAdmin") === "true";
    if (userId === actor.userId && !isAdmin) {
      throw new ValidationError(t("adminUsers.selfDemote"));
    }
    await setUserAdmin(db, userId, isAdmin);
    destination = flash(
      "/admin/users",
      t("adminUsers.roleChanged", {
        role: isAdmin ? t("common.adminRole") : t("common.playerRole"),
      }),
    );
  } catch (cause) {
    destination = failure("/admin/users", cause);
  }
  revalidatePath("/admin/users");
  revalidatePath("/players");
  redirect(destination);
}

/* ------------------------------------------------------------------ results */

export async function saveResultsAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const t = translator(await readLocale());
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
    destination = flash(`/admin/results?raceId=${raceId}`, t("adminResults.saved", { count: saved }));
  } catch (cause) {
    destination = failure(`/admin/results?raceId=${raceId}`, cause);
  }
  revalidatePath("/admin/results");
  redirect(destination);
}

/**
 * Reads the ticked boxes of one session. A ticked box is present in the form
 * data with the value "on"; an empty box is not sent at all.
 */
export async function saveIncidentsAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const t = translator(await readLocale());
  const raceId = requireId(formData.get("raceId"), "race");
  const session = parseSession(formData.get("session"));
  const target = `/admin/results?raceId=${raceId}`;

  let destination: string;
  try {
    const incidents = new Map<number, IncidentKind[]>();
    for (const driver of await listDrivers(db)) {
      const kinds: IncidentKind[] = [];
      if (formData.get(`collision_${driver.driverId}`) !== null) {
        kinds.push("COLLISION");
      }
      if (formData.get(`penalty_${driver.driverId}`) !== null) {
        kinds.push("PENALTY");
      }
      if (kinds.length > 0) {
        incidents.set(driver.driverId, kinds);
      }
    }
    const saved = await replaceIncidents(db, raceId, session, incidents);
    destination = flash(target, t("adminResults.incidentsSaved", { count: saved }));
  } catch (cause) {
    destination = failure(target, cause);
  }
  revalidatePath("/admin/results");
  redirect(destination);
}

export async function scoreRaceAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const t = translator(await readLocale());
  const raceId = requireId(formData.get("raceId"), "race");
  let destination: string;
  try {
    const report = await scoreRace(db, raceId);
    destination = flash(
      `/admin/results?raceId=${raceId}`,
      t("adminResults.scored", {
        count: report.scoredPredictions + report.scoredTeamPredictions,
        points: report.awardedPoints,
        deducted: report.deductedPoints,
      }),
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

/**
 * Imports a whole season with one click: the calendar with its dates and the
 * driver roster. Races and drivers that already exist are updated in place.
 */
export async function importSeasonAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const t = translator(await readLocale());
  let destination: string;
  try {
    const season = requireInt(formData.get("season"), "Season", 1950, 2100);
    const rounds = await fetchSeasonCalendar(season);

    // A new season can have a calendar before the teams announce their drivers.
    let drivers: ApiDriver[] = [];
    let driversNote: string | null = null;
    try {
      drivers = await fetchSeasonDrivers(season);
    } catch (cause) {
      driversNote = messageOf(cause);
    }

    const report = await importSeason(db, rounds, drivers);
    const parts = [
      t("adminImport.done", {
        season,
        racesAdded: report.racesAdded,
        racesUpdated: report.racesUpdated,
        driversAdded: report.driversAdded,
        driversUpdated: report.driversUpdated,
      }),
    ];
    if (driversNote) {
      parts.push(driversNote);
    }
    destination = flash("/admin", parts.join(" "));
  } catch (cause) {
    destination = failure("/admin", cause);
  }
  revalidatePath("/admin");
  revalidatePath("/admin/drivers");
  revalidatePath("/admin/races");
  redirect(destination);
}
