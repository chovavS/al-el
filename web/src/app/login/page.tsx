import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAction } from "@/app/actions/auth";
import { Flash, single } from "@/components/Flash";
import { readSessionUser } from "@/lib/session";

export const metadata = { title: "Sign in · F1 Fantasy" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (await readSessionUser()) {
    redirect("/dashboard");
  }
  const params = await searchParams;

  return (
    <>
      <section className="page-heading">
        <h1>Sign in</h1>
        <p className="muted">Predict the top 10 of every session and climb the leaderboard.</p>
      </section>

      <Flash
        error={single(params.error)}
        message={
          single(params.message) ??
          (single(params.expired) ? "Your session expired. Sign in again to continue." : undefined)
        }
      />

      <section className="card auth-card">
        <form action={loginAction} className="stacked-form">
          <label htmlFor="username">Username</label>
          <input id="username" name="username" autoComplete="username" defaultValue={single(params.username) ?? ""} required />

          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required />

          <div className="button-row">
            <button type="submit" className="primary-button">
              Sign in
            </button>
            <Link className="secondary-button" href="/register">
              Create an account
            </Link>
          </div>
        </form>
      </section>
    </>
  );
}
