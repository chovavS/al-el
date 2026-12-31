import { saveUserPointsAction, saveUserRoleAction } from "@/backend/actions/admin";
import { PlayerAvatar } from "@/frontend/Avatars";
import { Flash, single } from "@/frontend/Flash";
import { PageFailure } from "@/frontend/PageFailure";
import { listUsers } from "@/backend/data/accounts";
import { db } from "@/backend/db";
import { formatDateTime } from "@/backend/format";
import { translator } from "@/backend/i18n";
import { readLocale } from "@/backend/locale";
import { readPage } from "@/backend/page-safety";

export const metadata = { title: "Players · Admin" };

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const locale = await readLocale();
  const t = translator(locale);

  const loaded = await readPage(() => listUsers(db));
  if (!loaded.ok) {
    return <PageFailure message={loaded.message} />;
  }
  const users = loaded.data;

  return (
    <>
      <section className="page-heading">
        <h1>{t("adminUsers.heading")}</h1>
        <p className="muted">{t("adminUsers.lead")}</p>
      </section>

      <Flash error={single(params.error)} message={single(params.message)} />

      <section className="card">
        <h2>{t("adminUsers.all", { count: users.length })}</h2>
        {users.length === 0 ? (
          <p className="muted">{t("adminUsers.empty")}</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("common.player")}</th>
                <th>{t("adminUsers.email")}</th>
                <th>{t("common.role")}</th>
                <th>{t("common.joined")}</th>
                <th>{t("common.points")}</th>
                <th>{t("common.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.userId}>
                  <td>
                    <span className="player-cell">
                      <PlayerAvatar username={user.username} />
                      {user.username}
                    </span>
                  </td>
                  <td className="muted">{user.email}</td>
                  <td>{user.isAdmin ? t("common.adminRole") : t("common.playerRole")}</td>
                  <td className="muted">{formatDateTime(user.createdAt, locale)}</td>
                  <td className="points">{user.totalPoints}</td>
                  <td>
                    <form action={saveUserPointsAction} className="button-row">
                      <input type="hidden" name="userId" value={user.userId} />
                      <input
                        name="totalPoints"
                        type="number"
                        min={0}
                        max={1000000}
                        step={1}
                        defaultValue={user.totalPoints}
                        aria-label={t("adminUsers.pointsFor", { name: user.username })}
                        required
                      />
                      <button type="submit" className="secondary-button">
                        {t("common.save")}
                      </button>
                    </form>
                    <form action={saveUserRoleAction} className="button-row">
                      <input type="hidden" name="userId" value={user.userId} />
                      <input type="hidden" name="isAdmin" value={user.isAdmin ? "false" : "true"} />
                      <button type="submit" className="link-button">
                        {user.isAdmin ? t("adminUsers.makePlayer") : t("adminUsers.makeAdmin")}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="muted">{t("adminUsers.roleHint")}</p>
      </section>
    </>
  );
}
