import Link from "next/link";

export default function NotFound() {
  return (
    <section className="card">
      <h1>That page does not exist</h1>
      <p className="muted">The address may be mistyped, or the page may have been removed.</p>
      <div className="button-row">
        <Link className="primary-button" href="/">
          Back to the start
        </Link>
        <Link className="secondary-button" href="/leaderboard">
          Leaderboard
        </Link>
      </div>
    </section>
  );
}
