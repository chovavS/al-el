"use client";

import { usePathname } from "next/navigation";
import { setLocaleAction } from "@/backend/actions/language";
import type { Locale } from "@/backend/i18n";

/** Two small buttons; the current language is shown in bold. */
export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const pathname = usePathname();

  return (
    <form action={setLocaleAction} className="inline-form language-switch">
      <input type="hidden" name="next" value={pathname} />
      <button type="submit" name="locale" value="en" className={locale === "en" ? "language-active" : "link-button"} lang="en">
        English
      </button>
      <span aria-hidden="true" className="language-divider">
        /
      </span>
      <button type="submit" name="locale" value="he" className={locale === "he" ? "language-active" : "link-button"} lang="he">
        עברית
      </button>
    </form>
  );
}
