"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { autosavePredictionAction } from "@/backend/actions/predictions";

interface DriverOption {
  driverId: number;
  fullName: string;
  team: string;
}

interface Labels {
  position: string;
  driver: string;
  chooseDriver: string;
  save: string;
  cancel: string;
  saving: string;
  saved: string;
  failed: string;
  driverForPosition: string;
}

const SAVE_DELAY_MS = 900;

/**
 * The prediction table. Every change is saved after a short pause, so a player
 * never loses picks, and the Save button saves at once for peace of mind.
 */
export function PredictionForm({
  raceId,
  session,
  positions,
  drivers,
  initialPicks,
  isOpen,
  labels,
}: {
  raceId: number;
  session: "QUALIFYING" | "RACE";
  positions: number[];
  drivers: DriverOption[];
  initialPicks: Record<number, string>;
  isOpen: boolean;
  labels: Labels;
}) {
  const [picks, setPicks] = useState<Record<number, string>>(initialPicks);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const request = useRef(0);
  const saved = useRef(JSON.stringify(initialPicks));

  const pairsOf = (value: Record<number, string>): Array<[number, number]> =>
    Object.entries(value)
      .filter(([, driver]) => driver.length > 0)
      .map(([position, driver]) => [Number(position), Number(driver)] as [number, number]);

  const save = async (value: Record<number, string>) => {
    const pairs = pairsOf(value);
    if (pairs.length === 0) {
      setState("idle");
      return;
    }
    const id = request.current + 1;
    request.current = id;
    setState("saving");
    const result = await autosavePredictionAction(raceId, session, pairs);
    if (id !== request.current) {
      return;
    }
    if (result.ok) {
      saved.current = JSON.stringify(value);
      setState("saved");
      setError(undefined);
    } else {
      setState("error");
      setError(result.error);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    if (JSON.stringify(picks) === saved.current) {
      return;
    }
    if (timer.current) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(() => {
      void save(picks);
    }, SAVE_DELAY_MS);
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    };
    // `save` uses only refs and state setters, so the picks are the real input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picks, isOpen]);

  return (
    <section className="card">
      <table className="data-table prediction-table">
        <thead>
          <tr>
            <th>{labels.position}</th>
            <th>{labels.driver}</th>
          </tr>
        </thead>
        <tbody>
          {positions.map((position) => (
            <tr key={position}>
              <td className="position-cell">{position}</td>
              <td>
                <select
                  name={`position_${position}`}
                  className="driver-select"
                  aria-label={labels.driverForPosition.replace("{position}", String(position))}
                  value={picks[position] ?? ""}
                  disabled={!isOpen}
                  onChange={(event) =>
                    setPicks((current) => ({ ...current, [position]: event.target.value }))
                  }
                >
                  <option value="">{labels.chooseDriver}</option>
                  {drivers.map((driver) => (
                    <option key={driver.driverId} value={driver.driverId}>
                      {driver.fullName} · {driver.team}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="button-row">
        <button
          type="button"
          className="primary-button"
          disabled={!isOpen || state === "saving"}
          onClick={() => {
            if (timer.current) {
              clearTimeout(timer.current);
            }
            void save(picks);
          }}
        >
          {labels.save}
        </button>
        <Link className="secondary-button" href="/dashboard">
          {labels.cancel}
        </Link>
        <span
          className="autosave-status"
          data-state={state}
          role="status"
          aria-live="polite"
          title={error}
        >
          {state === "saving" ? labels.saving : null}
          {state === "saved" ? labels.saved : null}
          {state === "error" ? `${labels.failed}${error ? `: ${error}` : ""}` : null}
        </span>
      </div>
    </section>
  );
}
