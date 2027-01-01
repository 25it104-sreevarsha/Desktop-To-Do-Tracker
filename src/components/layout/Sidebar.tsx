import { AnimatePresence, motion } from "framer-motion";
import {
  AppWindow,
  BarChart3,
  Calendar,
  CheckSquare,
  Code2,
  Flame,
  LayoutGrid,
  ListTodo,
  NotebookPen,
  Repeat,
  Settings as SettingsIcon,
  Timer,
  User,
  X,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAppState } from "../../context/AppStateContext";
import { openMiniWidgetPopup } from "../../utils/helpers";
import ProgressRing from "../ui/ProgressRing";

const items = [
  { to: "/", label: "Dashboard", icon: LayoutGrid },
  { to: "/routines", label: "Routines & Timetable", icon: Repeat },
  { to: "/tasks", label: "Tasks", icon: ListTodo },
  { to: "/calendar", label: "Calendar", icon: Calendar },
  { to: "/habits", label: "Habits", icon: CheckSquare },
  { to: "/leetcode", label: "LeetCode", icon: Code2 },
  { to: "/pomodoro", label: "Focus Timer", icon: Timer },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/notes", label: "Notes", icon: NotebookPen },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
];

export default function Sidebar({
  mobileOpen = false,
  onCloseMobile,
}: {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}) {
  const { profile } = useAppState();
  const xpPct = Math.round((profile.xp / profile.xpToNext) * 100);

  const navContent = (onNavigate?: () => void) => (
    <div className="flex flex-col h-full gap-3">
      <div className="glass rounded-2xl p-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl aurora-ring flex items-center justify-center font-display font-bold text-white text-sm shrink-0">
          L
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-display font-semibold leading-tight">LifeOS</div>
          <div className="text-[11px] ink-muted font-mono">daily companion</div>
        </div>
        {onCloseMobile && (
          <button onClick={onCloseMobile} className="md:hidden p-1 rounded-lg hover:bg-white/10">
            <X size={18} />
          </button>
        )}
      </div>

      <nav className="glass rounded-2xl p-2 flex-1 flex flex-col gap-0.5 overflow-y-auto">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            onClick={onNavigate}
            className={({ isActive }) =>
              `relative flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors ${
                isActive ? "text-current font-medium" : "ink-muted hover:text-current hover:bg-white/5"
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId={onNavigate ? "nav-active-mobile" : "nav-active"}
                    className="absolute inset-0 rounded-xl"
                    style={{
                      backgroundImage: "linear-gradient(90deg, rgba(124,108,255,0.25), rgba(76,211,194,0.18))",
                    }}
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                <Icon size={16} className="relative z-10 shrink-0" />
                <span className="relative z-10 truncate">{label}</span>
              </>
            )}
          </NavLink>
        ))}

        <div className="mt-2 pt-2 border-t border-white/10">
          <button
            onClick={() => {
              openMiniWidgetPopup();
              onNavigate?.();
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-[var(--color-cyan)] hover:bg-white/5 transition-colors"
          >
            <AppWindow size={16} className="shrink-0" />
            <span className="truncate">Open Mini Widget</span>
          </button>
        </div>
      </nav>

      <NavLink
        to="/profile"
        onClick={onNavigate}
        className="glass rounded-2xl p-3.5 flex items-center gap-3 hover:bg-white/[0.06] transition-colors"
      >
        <ProgressRing progress={xpPct} size={42} strokeWidth={4}>
          <div className="w-7 h-7 rounded-full aurora-ring flex items-center justify-center">
            <User size={13} className="text-white" />
          </div>
        </ProgressRing>
        <div className="min-w-0">
          <div className="text-sm font-medium truncate">{profile.name}</div>
          <div className="text-[11px] ink-muted flex items-center gap-1">
            <Flame size={11} className="text-[var(--color-amber)]" /> {profile.streak}d · Lvl {profile.level}
          </div>
        </div>
      </NavLink>
    </div>
  );

  return (
    <>
      <aside className="hidden md:flex w-64 flex-col shrink-0 h-screen sticky top-0 p-4">
        {navContent()}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
              className="relative z-10 w-64 h-full p-4 app-bg"
            >
              {navContent(onCloseMobile)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
