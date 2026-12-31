"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/backend/auth";
import { submitPredictions, submitTeamPredictions } from "@/backend/data/entries";
import { db } from "@/backend/db";
import { POSITIONS, TEAM_POSITIONS } from "@/backend/scoring";
import type { SessionType } from "@/backend/types";
import { messageOf, requireId } from "@/backend/validation";

function parseSession(value: unknown): SessionType {
  return value === "RACE" ? "RACE" : "QUALIFYING";
}

/** Reads the ten selects into "position -> driver id", skipping empty picks. */
function readPicks(formData: FormData): Map<number, number> {
  const picks = new Map<number, number>();
  for (const position of POSITIONS) {
    const raw = formData.get(`position_${position}`);
    const text = typeof raw === "string" ? raw.trim() : "";
    if (text.length > 0) {
      picks.set(position, Number(text));
    }
  }
  return picks;
}

export async function submitPredictionAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const raceId = requireId(formData.get("raceId"), "race");
  const session = parseSession(formData.get("session"));
  const target = `/predict?raceId=${raceId}&session=${session}`;

  let destination: string;
  try {
    await submitPredictions(db, user.userId, raceId, session, readPicks(formData));
    destination = `${target}&saved=1`;
  } catch (cause) {
    destination = `${target}&error=${encodeURIComponent(messageOf(cause))}`;
  }
  redirect(destination);
}

export interface AutosaveResult {
  ok: boolean;
  savedAt: number;
  error?: string;
}

/**
 * Saves a draft while the player is still choosing. It reuses the same
 * validation as the Save button, so a draft can never hold invalid picks.
 */
export async function autosavePredictionAction(
  raceId: number,
  session: SessionType,
  pairs: Array<[number, number]>,
): Promise<AutosaveResult> {
  try {
    const user = await requireUser();
    await submitPredictions(db, user.userId, requireId(String(raceId), "race"), session, new Map(pairs));
    return { ok: true, savedAt: Date.now() };
  } catch (cause) {
    return { ok: false, savedAt: Date.now(), error: messageOf(cause) };
  }
}

/** The same autosave, for the three team places. */
export async function autosaveTeamPredictionAction(
  raceId: number,
  session: SessionType,
  pairs: Array<[number, string]>,
): Promise<AutosaveResult> {
  try {
    const user = await requireUser();
    await submitTeamPredictions(db, user.userId, requireId(String(raceId), "race"), session, new Map(pairs));
    return { ok: true, savedAt: Date.now() };
  } catch (cause) {
    return { ok: false, savedAt: Date.now(), error: messageOf(cause) };
  }
}

/** Reads the three team selects. */
function readTeamPicks(formData: FormData): Map<number, string> {
  const picks = new Map<number, string>();
  for (const position of TEAM_POSITIONS) {
    const raw = formData.get(`team_${position}`);
    const text = typeof raw === "string" ? raw.trim() : "";
    if (text.length > 0) {
      picks.set(position, text);
    }
  }
  return picks;
}

export async function submitTeamPredictionAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const raceId = requireId(formData.get("raceId"), "race");
  const session = parseSession(formData.get("session"));
  const target = `/predict?raceId=${raceId}&session=${session}`;

  let destination: string;
  try {
    await submitTeamPredictions(db, user.userId, raceId, session, readTeamPicks(formData));
    destination = `${target}&saved=1`;
  } catch (cause) {
    destination = `${target}&error=${encodeURIComponent(messageOf(cause))}`;
  }
  redirect(destination);
}
