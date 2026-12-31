import { importResultsAction, scoreRaceAction } from "@/backend/actions/admin";
import { translator, type Locale } from "@/backend/i18n";
import { sessionLabel } from "@/backend/scoring";
import { SESSION_TYPES } from "@/backend/types";

/** Runs the scoring transaction for one race. */
export function ScoreForm({ raceId, locale }: { raceId: number; locale: Locale }) {
  const t = translator(locale);

  return (
    <form action={scoreRaceAction} className="button-row">
      <input type="hidden" name="raceId" value={raceId} />
      <button type="submit" className="primary-button">
        {t("adminResults.score")}
      </button>
    </form>
  );
}

/**
 * Fills one session from the free Jolpica F1 API. Drivers are matched by name,
 * and names that are not in the roster are reported instead of being dropped.
 */
export function ImportForm({ raceId, locale }: { raceId: number; locale: Locale }) {
  const t = translator(locale);

  return (
    <form action={importResultsAction} className="grid-form">
      <input type="hidden" name="raceId" value={raceId} />
      <div>
        <label htmlFor="import-season">{t("adminResults.season")}</label>
        <input id="import-season" name="season" type="number" min={1950} max={2100} defaultValue={2026} required />
      </div>
      <div>
        <label htmlFor="import-round">{t("adminResults.round")}</label>
        <input
          id="import-round"
          name="round"
          type="number"
          min={1}
          max={40}
          placeholder={t("adminResults.roundPlaceholder")}
        />
        <span className="muted">{t("adminResults.roundHint")}</span>
      </div>
      <div>
        <label htmlFor="import-session">{t("adminResults.session")}</label>
        <select id="import-session" name="session" defaultValue="RACE">
          {SESSION_TYPES.map((session) => (
            <option key={session} value={session}>
              {sessionLabel(session, locale)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <button type="submit" className="secondary-button">
          {t("adminResults.import")}
        </button>
      </div>
    </form>
  );
}
