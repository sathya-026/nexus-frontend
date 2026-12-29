import { createContext, useContext } from "react";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

// Keep in sync with the pre-mount script in index.html
export const STORAGE_KEY = "nexus-theme";
export const DEFAULT_PREFERENCE: ThemePreference = "dark";

/** The toggle stays out of production until every page is migrated. */
export const THEME_TOGGLE_ENABLED: boolean =
  import.meta.env.DEV || import.meta.env.VITE_THEME_TOGGLE === "true";

export interface ThemeContextValue {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
