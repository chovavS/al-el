import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { readSessionUser } from "@/lib/session";

/** The navigation shell. The session is read on the server, never in the browser. */
export async function SiteHeader() {
  const user = await readSessionUser();

  return (
    <header className="site-header">
      <Link className="brand" href="/">
        F1 <span>Fantasy</span>
      </Link>
      <nav className="site-nav">
        {user ? (
          <>
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/leaderboard">Leaderboard</Link>
            {user.isAdmin ? <Link href="/admin">Admin</Link> : null}
            <span className="signed-in-as">
              Signed in as <strong>{user.username}</strong>
            </span>
            <form action={logoutAction} className="inline-form">
              <button type="submit" className="link-button">
                Sign out
              </button>
            </form>
          </>
        ) : (
          <>
            <Link href="/login">Sign in</Link>
            <Link href="/register">Register</Link>
          </>
        )}
      </nav>
    </header>
  );
}
