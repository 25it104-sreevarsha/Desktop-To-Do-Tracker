import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ThemeMode } from "../types";

type ThemePref = ThemeMode | "auto";

interface ThemeCtx {
  mode: ThemeMode;
  pref: ThemePref;
  setPref: (p: ThemePref) => void;
}

const Ctx = createContext<ThemeCtx | null>(null);

function systemPrefersLight() {
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [pref, setPref] = useState<ThemePref>("dark");
  const [systemLight, setSystemLight] = useState(systemPrefersLight());

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const listener = () => setSystemLight(mq.matches);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);

  const mode: ThemeMode = pref === "auto" ? (systemLight ? "light" : "dark") : pref;

  useEffect(() => {
    document.documentElement.classList.toggle("theme-light", mode === "light");
    document.documentElement.classList.toggle("theme-dark", mode === "dark");
  }, [mode]);

  const value = useMemo(() => ({ mode, pref, setPref }), [mode, pref]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
