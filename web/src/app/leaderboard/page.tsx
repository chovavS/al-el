import { topPlayers } from "@/lib/data/accounts";
import { db } from "@/lib/db";

export const metadata = { title: "Leaderboard · F1 Fantasy" };

export default async function LeaderboardPage() {
  const board = await topPlayers(db, 10);

  return (
    <>
      <section className="page-heading">
        <h1>Top 10</h1>
        <p className="muted">
          Everyone&apos;s points, highest first. The same data is available as JSON at <code>/api/leaderboard</code>.
        </p>
      </section>

      <section className="card">
        {board.length === 0 ? (
          <p className="muted">Nobody has scored points yet.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Player</th>
                <th>Points</th>
              </tr>
            </thead>
            <tbody>
              {board.map((entry) => (
                <tr key={entry.rank}>
                  <td className="position-cell">{entry.rank}</td>
                  <td>{entry.username}</td>
                  <td className="points">{entry.totalPoints}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
