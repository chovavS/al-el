import Link from "next/link";
import { translator } from "@/lib/i18n";
import { readLocale } from "@/lib/locale";

/** Shown instead of a page's content when its data could not be read. */
export async function PageFailure({ message }: { message: string }) {
  const t = translator(await readLocale());

  return (
    <section className="card">
      <h1>{t("failure.heading")}</h1>
      <p className="notice notice-error">{message}</p>
      <div className="button-row">
        <Link className="secondary-button" href="/">
          {t("failure.retry")}
        </Link>
      </div>
    </section>
  );
}
