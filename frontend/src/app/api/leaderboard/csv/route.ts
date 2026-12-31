import { topPlayers } from "@/backend/data/accounts";
import { db } from "@/backend/db";

/** The same table as /leaderboard, as a file that opens in a spreadsheet. */
export async function GET(): Promise<Response> {
  let board;
  try {
    board = await topPlayers(db, 1000);
  } catch (cause) {
    console.error("CSV export failed", cause);
    return new Response("The leaderboard is unavailable right now.\n", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  const lines = [
    "rank,username,points",
    ...board.map((entry) => `${entry.rank},${escapeCell(entry.username)},${entry.totalPoints}`),
  ];

  return new Response(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="leaderboard.csv"',
      "Cache-Control": "no-store",
    },
  });
}

/** Quotes a cell that could break the row, and doubles inner quotes. */
function escapeCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
