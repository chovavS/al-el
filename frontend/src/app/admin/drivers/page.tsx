import { deleteDriverAction, saveDriverAction } from "@/backend/actions/admin";
import { DriverAvatar } from "@/frontend/Avatars";
import { Flash, single } from "@/frontend/Flash";
import { listDrivers } from "@/backend/data/drivers";
import { db } from "@/backend/db";
import { translator } from "@/backend/i18n";
import { readLocale } from "@/backend/locale";

export const metadata = { title: "Drivers · Admin" };

export default async function AdminDriversPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const t = translator(await readLocale());
  const drivers = await listDrivers(db);

  return (
    <>
      <section className="page-heading">
        <h1>{t("adminDrivers.heading")}</h1>
        <p className="muted">{t("adminDrivers.lead")}</p>
      </section>

      <Flash error={single(params.error)} message={single(params.message)} />

      <section className="card">
        <h2>{t("adminDrivers.add")}</h2>
        <form action={saveDriverAction} className="grid-form">
          <div>
            <label htmlFor="new-fullName">{t("common.fullName")}</label>
            <input id="new-fullName" name="fullName" maxLength={80} required />
          </div>
          <div>
            <label htmlFor="new-team">{t("common.team")}</label>
            <input id="new-team" name="team" maxLength={80} required />
          </div>
          <div>
            <label htmlFor="new-carNumber">{t("common.carNumber")}</label>
            <input id="new-carNumber" name="carNumber" type="number" min={1} max={99} required />
          </div>
          <div>
            <label htmlFor="new-imageUrl">{t("common.imageUrlOptional")}</label>
            <input id="new-imageUrl" name="imageUrl" maxLength={255} />
          </div>
          <div>
            <button type="submit" className="primary-button">
              {t("adminDrivers.addButton")}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>{t("adminDrivers.roster", { count: drivers.length })}</h2>
        {drivers.length === 0 ? (
          <p className="muted">{t("adminDrivers.empty")}</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>{t("common.name")}</th>
                <th>{t("common.team")}</th>
                <th>{t("common.count")}</th>
                <th>{t("common.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {drivers.map((driver) => (
                <tr key={driver.driverId}>
                  <td colSpan={3}>
                    <form action={saveDriverAction} className="grid-form">
                      <input type="hidden" name="driverId" value={driver.driverId} />
                      <div>
                        <label htmlFor={`name-${driver.driverId}`} className="driver-label">
                          <DriverAvatar
                            name={driver.fullName}
                            team={driver.team}
                            imageUrl={driver.imageUrl}
                            size={22}
                          />
                          {t("common.fullName")}
                        </label>
                        <input
                          id={`name-${driver.driverId}`}
                          name="fullName"
                          defaultValue={driver.fullName}
                          maxLength={80}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`team-${driver.driverId}`}>{t("common.team")}</label>
                        <input id={`team-${driver.driverId}`} name="team" defaultValue={driver.team} maxLength={80} required />
                      </div>
                      <div>
                        <label htmlFor={`number-${driver.driverId}`}>{t("common.carNumber")}</label>
                        <input
                          id={`number-${driver.driverId}`}
                          name="carNumber"
                          type="number"
                          min={1}
                          max={99}
                          defaultValue={driver.carNumber}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`image-${driver.driverId}`}>{t("common.imageUrl")}</label>
                        <input
                          id={`image-${driver.driverId}`}
                          name="imageUrl"
                          defaultValue={driver.imageUrl ?? ""}
                          maxLength={255}
                        />
                      </div>
                      <div className="button-row">
                        <button type="submit" className="secondary-button">
                          {t("common.save")}
                        </button>
                      </div>
                    </form>
                  </td>
                  <td>
                    <form action={deleteDriverAction}>
                      <input type="hidden" name="driverId" value={driver.driverId} />
                      <button type="submit" className="danger-button">
                        {t("common.delete")}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
