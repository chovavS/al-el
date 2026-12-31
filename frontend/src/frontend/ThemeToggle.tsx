"use client";

import { usePathname } from "next/navigation";
import { setThemeAction } from "@/backend/actions/theme";
import type { Theme } from "@/backend/theme";

/** One small button that flips the theme and keeps the current page. */
export function ThemeToggle({ theme, label }: { theme: Theme; label: string }) {
  const pathname = usePathname();

  return (
    <form action={setThemeAction} className="inline-form theme-toggle">
      <input type="hidden" name="next" value={pathname} />
      <input type="hidden" name="theme" value={theme === "dark" ? "light" : "dark"} />
      <button type="submit" className="link-button" title={label} aria-label={label}>
        {theme === "dark" ? "☀" : "☾"}
      </button>
    </form>
  );
}
