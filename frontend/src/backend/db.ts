import { Pool } from "pg";
import { ConfigurationError } from "./errors";
import type { SqlDatabase, SqlRunner } from "./sql";

/**
 * One pool per server instance. In development Next.js reloads modules, so the
 * pool is cached on globalThis to avoid leaking connections.
 */
const globalForPool = globalThis as unknown as { f1Pool?: Pool };

export function getPool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new ConfigurationError("The database is not configured: DATABASE_URL is missing on this server.");
  }
  if (!globalForPool.f1Pool) {
    const pool = new Pool({
      connectionString: url,
      max: Number(process.env.PG_POOL_MAX ?? 3),
      // A hung database must fail with an error, not leave the request waiting.
      connectionTimeoutMillis: Number(process.env.PG_CONNECT_TIMEOUT_MS ?? 10_000),
      idleTimeoutMillis: 30_000,
    });
    // An idle client can fail on its own (database restart, dropped network).
    // Without a listener that event would take the whole server process down.
    pool.on("error", (cause) => {
      console.error("An idle database connection failed", cause);
    });
    globalForPool.f1Pool = pool;
  }
  return globalForPool.f1Pool;
}

const poolRunner: SqlRunner = {
  async query<R = Record<string, unknown>>(text: string, params?: unknown[]): Promise<R[]> {
    const result = await getPool().query(text, params);
    return result.rows as R[];
  },
};

/**
 * The application database. A transaction takes one pooled client so every
 * statement inside it runs on the same connection.
 */
export const db: SqlDatabase = {
  query: poolRunner.query,

  async transaction<T>(work: (tx: SqlRunner) => Promise<T>): Promise<T> {
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      const runner: SqlRunner = {
        async query<R = Record<string, unknown>>(text: string, params?: unknown[]): Promise<R[]> {
          const result = await client.query(text, params);
          return result.rows as R[];
        },
      };
      const value = await work(runner);
      await client.query("COMMIT");
      return value;
    } catch (cause) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw cause;
    } finally {
      client.release();
    }
  },
};
