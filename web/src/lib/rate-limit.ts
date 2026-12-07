/**
 * A small guard against password guessing.
 *
 * Counters live in this process only, so on a serverless host the limit applies
 * per instance: it makes repeated guessing slow without introducing a store,
 * and a restart simply clears it.
 */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_FAILURES = 8;
const MAX_KEYS = 5_000;

const failures = new Map<string, number[]>();

export const THROTTLE_MESSAGE = "Too many sign-in attempts. Wait a few minutes and try again.";

export function isThrottled(key: string, now: number = Date.now()): boolean {
  const stamps = failures.get(key);
  if (!stamps) {
    return false;
  }
  const recent = stamps.filter((stamp) => now - stamp < WINDOW_MS);
  if (recent.length === 0) {
    failures.delete(key);
    return false;
  }
  failures.set(key, recent);
  return recent.length >= MAX_FAILURES;
}

export function recordFailure(key: string, now: number = Date.now()): void {
  if (failures.size >= MAX_KEYS) {
    failures.clear();
  }
  const stamps = failures.get(key) ?? [];
  stamps.push(now);
  failures.set(key, stamps);
}

export function clearFailures(key: string): void {
  failures.delete(key);
}
