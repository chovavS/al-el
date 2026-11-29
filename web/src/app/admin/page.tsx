import { countUsers } from "@/lib/data/accounts";
import { countDrivers } from "@/lib/data/drivers";
import { countRaces } from "@/lib/data/races";
import { countPredictions, countResults } from "@/lib/data/scoring-run";
import { db } from "@/lib/db";

export const metadata = { title: "Admin · F1 Fantasy" };

export default async function AdminHomePage() {
  const [users, drivers, races, predictions, results] = await Promise.all([
    countUsers(db),
    countDrivers(db),
    countRaces(db),
    countPredictions(db),
    countResults(db),
  ]);

  const stats = [
    { label: "Players", value: users },
    { label: "Drivers", value: drivers },
    { label: "Races", value: races },
    { label: "Predictions", value: predictions },
    { label: "Official results", value: results },
  ];

  return (
    <>
      <section className="page-heading">
        <h1>Admin</h1>
        <p className="muted">
          Everything the league needs: the driver roster, the calendar, the official results and the scoring run.
        </p>
      </section>

      <section className="card">
        <h2>At a glance</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Entity</th>
              <th>Count</th>
            </tr>
          </thead>
          <tbody>
            {stats.map((stat) => (
              <tr key={stat.label}>
                <td>{stat.label}</td>
                <td className="points">{stat.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2>Typical order of work</h2>
        <ol className="muted">
          <li>Add the drivers and the races for the season.</li>
          <li>Players submit their top 10 for qualifying and for the race.</li>
          <li>Enter the official results (by hand or from the F1 API).</li>
          <li>Score the race, which updates every player&apos;s total.</li>
        </ol>
      </section>
    </>
  );
}
