import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

/** Every /admin page is guarded here, so no admin screen can forget the check. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();

  return (
    <>
      <nav className="button-row admin-actions">
        <Link className="secondary-button" href="/admin">
          Overview
        </Link>
        <Link className="secondary-button" href="/admin/drivers">
          Drivers
        </Link>
        <Link className="secondary-button" href="/admin/races">
          Races
        </Link>
        <Link className="secondary-button" href="/admin/results">
          Results &amp; scoring
        </Link>
        <Link className="secondary-button" href="/dashboard">
          Back to the site
        </Link>
      </nav>
      {children}
    </>
  );
}
