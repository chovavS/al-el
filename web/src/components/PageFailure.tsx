import Link from "next/link";

/** Shown instead of a page's content when its data could not be read. */
export function PageFailure({ message }: { message: string }) {
  return (
    <section className="card">
      <h1>This page is unavailable right now</h1>
      <p className="notice notice-error">{message}</p>
      <div className="button-row">
        <Link className="secondary-button" href="/">
          Try again from the start
        </Link>
      </div>
    </section>
  );
}
