// useWidgetTheme.ts
import { useEffect, useState } from "react";
import { resolveTokens } from "../theme";
import type { ThemeName } from "../theme";

export function useWidgetTheme(theme: ThemeName) {
  const [tokens, setTokens] = useState(() => resolveTokens(theme));

  useEffect(() => {
    setTokens(resolveTokens(theme));
    if (theme !== "system") return;

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => setTokens(resolveTokens("system"));
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [theme]);

  return { tokens };
}