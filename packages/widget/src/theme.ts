import type React from "react";

export type ThemeName = "dark" | "light" | "system";

export interface ThemeTokens {
  bg: string;
  surface: string;
  border: string;
  text: string;
  textMuted: string;
  inputBg: string;
  inputBorder: string;
  inputBorderFocus: string;
  error: string;
}

const dark: ThemeTokens = {
  bg: "#0d0d1a",
  surface: "rgba(255,255,255,0.06)",
  border: "rgba(255,255,255,0.08)",
  text: "rgba(255,255,255,0.82)",
  textMuted: "rgba(255,255,255,0.25)",
  inputBg: "rgba(255,255,255,0.05)",
  inputBorder: "rgba(255,255,255,0.08)",
  inputBorderFocus: "rgba(255,255,255,0.20)",
  error: "rgba(248,113,113,0.75)",
};

const light: ThemeTokens = {
  bg: "#f8f9fb",
  surface: "rgba(0,0,0,0.055)",
  border: "rgba(0,0,0,0.09)",
  text: "rgba(0,0,0,0.82)",
  textMuted: "rgba(0,0,0,0.38)",
  inputBg: "rgba(0,0,0,0.04)",
  inputBorder: "rgba(0,0,0,0.10)",
  inputBorderFocus: "rgba(0,0,0,0.22)",
  error: "rgba(220,38,38,0.80)",
};

export function resolveTokens(theme: ThemeName): ThemeTokens {
  if (theme === "system") {
    const prefersDark =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    return prefersDark ? dark : light;
  }
  return theme === "dark" ? dark : light;
}

// Returns an object safe to spread onto a React style prop
export function tokensToVars(t: ThemeTokens): React.CSSProperties {
  return {
    "--nx-bg": t.bg,
    "--nx-surface": t.surface,
    "--nx-border": t.border,
    "--nx-text": t.text,
    "--nx-text-muted": t.textMuted,
    "--nx-input-bg": t.inputBg,
    "--nx-input-border": t.inputBorder,
    "--nx-input-border-focus": t.inputBorderFocus,
    "--nx-error": t.error,
  } as React.CSSProperties;
}