import { PlayerAvatar } from "@/frontend/Avatars";
import { PageFailure } from "@/frontend/PageFailure";
import { requireUser } from "@/backend/auth";
import { listUsers } from "@/backend/data/accounts";
import { db } from "@/backend/db";
import { translator } from "@/backend/i18n";
import { readLocale } from "@/backend/locale";
import { readPage } from "@/backend/page-safety";

export const metadata = { title: "Players · F1 Fantasy" };

export default async function PlayersPage() {
  await requireUser();
  const t = translator(await readLocale());

  const loaded = await readPage(() => listUsers(db));
  if (!loaded.ok) {
    return <PageFailure message={loaded.message} />;
  }
  const players = loaded.data;

  return (
    <>
      <section className="page-heading">
        <h1>{t("players.heading")}</h1>
        <p className="muted">{t("players.lead")}</p>
      </section>

      <section className="card">
        <div className="button-row">
          <a className="secondary-button" href="/api/leaderboard/csv">
            {t("common.downloadCsv")}
          </a>
        </div>

        {players.length === 0 ? (
          <p className="muted">{t("players.empty")}</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("common.count")}</th>
                <th>{t("common.player")}</th>
                <th>{t("common.role")}</th>
                <th>{t("common.joined")}</th>
                <th>{t("common.points")}</th>
              </tr>
            </thead>
            <tbody>
              {players.map((player, index) => (
                <tr key={player.userId}>
                  <td className="position-cell">{index + 1}</td>
                  <td>
                    <span className="player-cell">
                      <PlayerAvatar username={player.username} />
                      {player.username}
                    </span>
                  </td>
                  <td>{player.isAdmin ? t("common.adminRole") : t("common.playerRole")}</td>
                  <td className="muted">{new Date(player.createdAt).toISOString().slice(0, 10)}</td>
                  <td className="points">{player.totalPoints}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
