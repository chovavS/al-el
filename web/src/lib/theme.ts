import { cookies } from "next/headers";

export type Theme = "dark" | "light";
export const THEME_COOKIE = "f1_theme";
export const DEFAULT_THEME: Theme = "dark";

export function isTheme(value: unknown): value is Theme {
  return value === "dark" || value === "light";
}

/** The theme the visitor picked last time. Dark until they pick light. */
export async function readTheme(): Promise<Theme> {
  const store = await cookies();
  const value = store.get(THEME_COOKIE)?.value;
  return isTheme(value) ? value : DEFAULT_THEME;
}
