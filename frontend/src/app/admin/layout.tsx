import Link from "next/link";
import { requireAdmin } from "@/backend/auth";
import { translator } from "@/backend/i18n";
import { readLocale } from "@/backend/locale";

/** Every /admin page is guarded here, so no admin screen can forget the check. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const t = translator(await readLocale());

  return (
    <>
      <nav className="button-row admin-actions">
        <Link className="secondary-button" href="/admin">
          {t("adminNav.overview")}
        </Link>
        <Link className="secondary-button" href="/admin/drivers">
          {t("adminNav.drivers")}
        </Link>
        <Link className="secondary-button" href="/admin/races">
          {t("adminNav.races")}
        </Link>
        <Link className="secondary-button" href="/admin/users">
          {t("adminNav.players")}
        </Link>
        <Link className="secondary-button" href="/admin/results">
          {t("adminNav.results")}
        </Link>
        <Link className="secondary-button" href="/dashboard">
          {t("adminNav.back")}
        </Link>
      </nav>
      {children}
    </>
  );
}
