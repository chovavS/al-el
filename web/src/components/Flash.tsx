/** Success and error banners, driven by the `message` / `error` query parameters. */
export function Flash({ message, error }: { message?: string; error?: string }) {
  return (
    <>
      {message ? <p className="notice notice-success">{message}</p> : null}
      {error ? <p className="notice notice-error">{error}</p> : null}
    </>
  );
}

/** Reads a single value from Next.js searchParams, which may be an array. */
export function single(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}
