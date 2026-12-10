import { PlayerAvatar } from "@/components/Avatars";
import { PageFailure } from "@/components/PageFailure";
import { topPlayers } from "@/lib/data/accounts";
import { db } from "@/lib/db";
import { translator } from "@/lib/i18n";
import { readLocale } from "@/lib/locale";
import { readPage } from "@/lib/page-safety";

export const metadata = { title: "Leaderboard · F1 Fantasy" };

export default async function LeaderboardPage() {
  const locale = await readLocale();
  const t = translator(locale);

  const loaded = await readPage(() => topPlayers(db, 10));
  if (!loaded.ok) {
    return <PageFailure message={loaded.message} />;
  }
  const board = loaded.data;

  return (
    <>
      <section className="page-heading">
        <h1>{t("leaderboard.heading")}</h1>
        <p className="muted">
          {t("leaderboard.lead")} <code>/api/leaderboard</code>.
        </p>
      </section>

      <section className="card">
        <div className="button-row">
          <a className="secondary-button" href="/api/leaderboard/csv">
            {t("common.downloadCsv")}
          </a>
        </div>

        {board.length === 0 ? (
          <p className="muted">{t("leaderboard.empty")}</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("common.count")}</th>
                <th>{t("common.player")}</th>
                <th>{t("common.points")}</th>
              </tr>
            </thead>
            <tbody>
              {board.map((entry) => (
                <tr key={entry.rank}>
                  <td className="position-cell">{entry.rank}</td>
                  <td>
                    <span className="player-cell">
                      <PlayerAvatar username={entry.username} />
                      {entry.username}
                    </span>
                  </td>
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
