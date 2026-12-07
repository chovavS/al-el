import { importResultsAction, scoreRaceAction } from "@/app/actions/admin";
import { sessionLabel } from "@/lib/scoring";
import { SESSION_TYPES } from "@/lib/types";

/** Runs the scoring transaction for one race. */
export function ScoreForm({ raceId }: { raceId: number }) {
  return (
    <form action={scoreRaceAction} className="button-row">
      <input type="hidden" name="raceId" value={raceId} />
      <button type="submit" className="primary-button">
        Score this race
      </button>
    </form>
  );
}

/**
 * Fills one session from the free Jolpica F1 API. Drivers are matched by name,
 * and names that are not in the roster are reported instead of being dropped.
 */
export function ImportForm({ raceId }: { raceId: number }) {
  return (
    <form action={importResultsAction} className="grid-form">
      <input type="hidden" name="raceId" value={raceId} />
      <div>
        <label htmlFor="import-season">Season</label>
        <input id="import-season" name="season" type="number" min={1950} max={2100} defaultValue={2026} required />
      </div>
      <div>
        <label htmlFor="import-round">Round (optional)</label>
        <input
          id="import-round"
          name="round"
          type="number"
          min={1}
          max={40}
          placeholder="from the F1 calendar"
        />
        <span className="muted">Leave empty to use the round the F1 calendar lists for this track.</span>
      </div>
      <div>
        <label htmlFor="import-session">Session</label>
        <select id="import-session" name="session" defaultValue="RACE">
          {SESSION_TYPES.map((session) => (
            <option key={session} value={session}>
              {sessionLabel(session)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <button type="submit" className="secondary-button">
          Import from the F1 API
        </button>
      </div>
    </form>
  );
}
