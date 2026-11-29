import { deleteDriverAction, saveDriverAction } from "@/app/actions/admin";
import { Flash, single } from "@/components/Flash";
import { listDrivers } from "@/lib/data/drivers";
import { db } from "@/lib/db";

export const metadata = { title: "Drivers · Admin" };

export default async function AdminDriversPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const drivers = await listDrivers(db);

  return (
    <>
      <section className="page-heading">
        <h1>Drivers</h1>
        <p className="muted">
          Keep the official spelling of the name: the F1 API import matches results by it.
        </p>
      </section>

      <Flash error={single(params.error)} message={single(params.message)} />

      <section className="card">
        <h2>Add a driver</h2>
        <form action={saveDriverAction} className="grid-form">
          <div>
            <label htmlFor="new-fullName">Full name</label>
            <input id="new-fullName" name="fullName" maxLength={80} required />
          </div>
          <div>
            <label htmlFor="new-team">Team</label>
            <input id="new-team" name="team" maxLength={80} required />
          </div>
          <div>
            <label htmlFor="new-carNumber">Car number</label>
            <input id="new-carNumber" name="carNumber" type="number" min={1} max={99} required />
          </div>
          <div>
            <label htmlFor="new-imageUrl">Image URL (optional)</label>
            <input id="new-imageUrl" name="imageUrl" maxLength={255} />
          </div>
          <div>
            <button type="submit" className="primary-button">
              Add driver
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Roster ({drivers.length})</h2>
        {drivers.length === 0 ? (
          <p className="muted">No drivers yet.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Team</th>
                <th>#</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {drivers.map((driver) => (
                <tr key={driver.driverId}>
                  <td colSpan={3}>
                    <form action={saveDriverAction} className="grid-form">
                      <input type="hidden" name="driverId" value={driver.driverId} />
                      <div>
                        <label htmlFor={`name-${driver.driverId}`}>Full name</label>
                        <input
                          id={`name-${driver.driverId}`}
                          name="fullName"
                          defaultValue={driver.fullName}
                          maxLength={80}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor={`team-${driver.driverId}`}>Team</label>
                        <input id={`team-${driver.driverId}`} name="team" defaultValue={driver.team} maxLength={80} required />
                      </div>
                      <div>
                        <label htmlFor={`number-${driver.driverId}`}>Car number</label>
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
                        <label htmlFor={`image-${driver.driverId}`}>Image URL</label>
                        <input
                          id={`image-${driver.driverId}`}
                          name="imageUrl"
                          defaultValue={driver.imageUrl ?? ""}
                          maxLength={255}
                        />
                      </div>
                      <div className="button-row">
                        <button type="submit" className="secondary-button">
                          Save
                        </button>
                      </div>
                    </form>
                  </td>
                  <td>
                    <form action={deleteDriverAction}>
                      <input type="hidden" name="driverId" value={driver.driverId} />
                      <button type="submit" className="danger-button">
                        Delete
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
