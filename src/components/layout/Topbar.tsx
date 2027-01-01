import { AppWindow, Menu as MenuIcon, Moon, Plus, Search, Sun, SunMoon } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppState } from "../../context/AppStateContext";
import { useTheme } from "../../context/ThemeContext";
import { openMiniWidgetPopup } from "../../utils/helpers";
import Button from "../ui/Button";
import QuickAddModal from "./QuickAddModal";

export default function Topbar({ onMenu }: { onMenu?: () => void }) {
  const navigate = useNavigate();
  const { pref, setPref } = useTheme();
  const { tasks } = useAppState();
  const [search, setSearch] = useState("");
  const [quickAdd, setQuickAdd] = useState(false);

  const results = search.trim()
    ? tasks.filter((t) => t.title.toLowerCase().includes(search.toLowerCase())).slice(0, 5)
    : [];

  const cycleTheme = () => setPref(pref === "dark" ? "light" : pref === "light" ? "auto" : "dark");
  const ThemeIcon = pref === "dark" ? Moon : pref === "light" ? Sun : SunMoon;

  return (
    <header className="sticky top-0 z-30 px-4 md:px-6 pt-4">
      <div className="glass rounded-2xl px-4 py-3 flex items-center gap-3">
        <button onClick={onMenu} className="md:hidden p-1.5 -ml-1 rounded-lg hover:bg-white/10">
          <MenuIcon size={20} />
        </button>

        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 ink-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks…"
            className="w-full bg-white/[0.04] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-sm outline-none focus:border-[var(--color-cyan)]/50 transition-colors"
          />
          {results.length > 0 && (
            <div className="absolute top-full mt-2 left-0 right-0 glass-strong rounded-xl p-2 space-y-1 z-40">
              {results.map((r) => (
                <button
                  key={r.id}
                  onClick={() => {
                    setSearch("");
                    navigate("/tasks");
                  }}
                  className="w-full text-left text-sm px-2.5 py-1.5 rounded-lg hover:bg-white/10 truncate transition-colors"
                >
                  {r.title}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1" />

        <button
          onClick={openMiniWidgetPopup}
          title="Open Desktop Mini Widget"
          className="hidden sm:inline-flex p-2 rounded-xl border border-white/10 hover:bg-white/5 transition-colors text-[var(--color-cyan)]"
        >
          <AppWindow size={16} />
        </button>

        <button
          onClick={cycleTheme}
          title={`Theme: ${pref}`}
          className="p-2 rounded-xl border border-white/10 hover:bg-white/5 transition-colors"
        >
          <ThemeIcon size={16} />
        </button>

        <Button size="sm" onClick={() => setQuickAdd(true)}>
          <Plus size={16} /> Quick add
        </Button>
      </div>
      <QuickAddModal open={quickAdd} onClose={() => setQuickAdd(false)} />
    </header>
  );
}
