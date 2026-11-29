/**
 * The smallest database interface the data layer needs.
 *
 * Production uses a `pg` pool, while `scripts/verify-db.ts` runs the very same
 * functions against an in-process Postgres (PGlite), so the SQL is exercised
 * without a server.
 */
export interface SqlRunner {
  query<R = Record<string, unknown>>(text: string, params?: unknown[]): Promise<R[]>;
}

export interface SqlDatabase extends SqlRunner {
  transaction<T>(work: (tx: SqlRunner) => Promise<T>): Promise<T>;
}
