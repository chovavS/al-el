"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * The last line of defence: a page that throws for any reason still shows a
 * short explanation and a way forward instead of the framework's error screen.
 * The details stay in the server log.
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Page failed", error);
  }, [error]);

  return (
    <section className="card">
      <h1>Something went wrong on this page</h1>
      <p className="notice notice-error">
        The server could not finish this request. If the site was just set up, the database may still be loading. Try
        again in a moment.
      </p>
      <div className="button-row">
        <button type="button" className="primary-button" onClick={() => reset()}>
          Try again
        </button>
        <Link className="secondary-button" href="/">
          Back to the start
        </Link>
      </div>
    </section>
  );
}
