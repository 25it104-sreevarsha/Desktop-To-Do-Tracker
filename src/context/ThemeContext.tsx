import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ThemeMode } from "../types";
import { THEME_KEY } from "../utils/constants";

type ThemePref = ThemeMode | "auto";

interface ThemeCtx {
  mode: ThemeMode;
  pref: ThemePref;
  setPref: (p: ThemePref) => void;
}

const Ctx = createContext<ThemeCtx | null>(null);

function systemPrefersLight() {
  return typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
}

function loadThemePref(): ThemePref {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light" || saved === "auto") return saved;
  } catch {
    // ignore storage errors
  }
  return "dark";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>(loadThemePref);
  const [systemLight, setSystemLight] = useState(systemPrefersLight());

  const setPref = (p: ThemePref) => {
    setPrefState(p);
    try {
      localStorage.setItem(THEME_KEY, p);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const listener = () => setSystemLight(mq.matches);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY && (e.newValue === "dark" || e.newValue === "light" || e.newValue === "auto")) {
        setPrefState(e.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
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
