import { messageOf } from "./validation";

/**
 * Server Components have no try/catch of their own, so a page reads its data
 * through this: a database problem becomes one short, safe sentence instead of
 * a generic 500, and the full error still goes to the server log.
 */
export type PageResult<T> = { ok: true; data: T } | { ok: false; message: string };

export async function readPage<T>(work: () => Promise<T>): Promise<PageResult<T>> {
  try {
    return { ok: true, data: await work() };
  } catch (cause) {
    return { ok: false, message: messageOf(cause) };
  }
}
