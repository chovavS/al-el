"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LOCALE_COOKIE, translator, type Locale } from "@/backend/i18n";

/**
 * The last line of defence: a page that throws for any reason still shows a
 * short explanation and a way forward instead of the framework's error screen.
 * The details stay in the server log.
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // The error screen runs in the browser, so the language comes from the cookie.
  const [locale, setLocale] = useState<Locale>("en");

  useEffect(() => {
    console.error("Page failed", error);
    const match = document.cookie.split("; ").find((entry) => entry.startsWith(`${LOCALE_COOKIE}=`));
    if (match && match.endsWith("=he")) {
      setLocale("he");
    }
  }, [error]);

  const t = translator(locale);

  return (
    <section className="card">
      <h1>{t("error.heading")}</h1>
      <p className="notice notice-error">{t("error.body")}</p>
      <div className="button-row">
        <button type="button" className="primary-button" onClick={() => reset()}>
          {t("error.retry")}
        </button>
        <Link className="secondary-button" href="/">
          {t("error.back")}
        </Link>
      </div>
    </section>
  );
}
