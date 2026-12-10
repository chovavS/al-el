import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { isRtl } from "@/lib/i18n";
import { readLocale } from "@/lib/locale";
import { readTheme } from "@/lib/theme";

export const metadata: Metadata = {
  title: "F1 Fantasy",
  description: "Predict the top 10 of every Formula 1 session and compete on the leaderboard.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, theme] = await Promise.all([readLocale(), readTheme()]);

  return (
    <html lang={locale} dir={isRtl(locale) ? "rtl" : "ltr"} data-theme={theme}>
      <body>
        <a className="skip-link" href="#main">
          {locale === "he" ? "דלג לתוכן" : "Skip to content"}
        </a>
        <SiteHeader locale={locale} theme={theme} />
        <main className="page" id="main">
          {children}
        </main>
      </body>
    </html>
  );
}
