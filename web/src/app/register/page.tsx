import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "@/app/actions/auth";
import { Flash, single } from "@/components/Flash";
import { readSessionUser } from "@/lib/session";

export const metadata = { title: "Register · F1 Fantasy" };

export default async function RegisterPage({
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
        <h1>Create an account</h1>
        <p className="muted">Free, no e-mail confirmation. You can start predicting right away.</p>
      </section>

      <Flash error={single(params.error)} message={single(params.message)} />

      <section className="card auth-card">
        <form action={registerAction} className="stacked-form">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            name="username"
            autoComplete="username"
            defaultValue={single(params.username) ?? ""}
            minLength={3}
            maxLength={50}
            required
          />

          <label htmlFor="email">E-mail</label>
          <input id="email" name="email" type="email" autoComplete="email" defaultValue={single(params.email) ?? ""} required />

          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />

          <label htmlFor="confirmPassword">Repeat password</label>
          <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required />

          <div className="button-row">
            <button type="submit" className="primary-button">
              Register
            </button>
            <Link className="secondary-button" href="/login">
              I already have an account
            </Link>
          </div>
        </form>
      </section>
    </>
  );
}
