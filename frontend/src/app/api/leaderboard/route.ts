import { NextResponse } from "next/server";
import { topPlayers } from "@/backend/data/accounts";
import { db } from "@/backend/db";

/** Public JSON view of the leaderboard, the same data as the /leaderboard page. */
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const board = await topPlayers(db, 10);
    return NextResponse.json({ leaderboard: board }, { headers: { "cache-control": "no-store" } });
  } catch (cause) {
    console.error("Leaderboard API failed", cause);
    return NextResponse.json({ error: "The leaderboard is unavailable." }, { status: 503 });
  }
}
