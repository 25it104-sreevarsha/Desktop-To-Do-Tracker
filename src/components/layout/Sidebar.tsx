import { motion } from "framer-motion";
import {
  BarChart3,
  Calendar,
  CheckSquare,
  Flame,
  LayoutGrid,
  ListTodo,
  NotebookPen,
  Settings as SettingsIcon,
  Timer,
  User,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAppState } from "../../context/AppStateContext";
import ProgressRing from "../ui/ProgressRing";

const items = [
  { to: "/", label: "Dashboard", icon: LayoutGrid },
  { to: "/tasks", label: "Tasks", icon: ListTodo },
  { to: "/calendar", label: "Calendar", icon: Calendar },
  { to: "/habits", label: "Habits", icon: CheckSquare },
  { to: "/leetcode", label: "LeetCode", icon: BarChart3 },
  { to: "/pomodoro", label: "Focus Timer", icon: Timer },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/notes", label: "Notes", icon: NotebookPen },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
];

export default function Sidebar() {
  const { profile } = useAppState();
  const xpPct = Math.round((profile.xp / profile.xpToNext) * 100);

  return (
    <aside className="hidden md:flex w-64 flex-col shrink-0 h-screen sticky top-0 p-4 gap-4">
      <div className="glass rounded-2xl p-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl aurora-ring flex items-center justify-center font-display font-bold text-white text-sm">
          L
        </div>
        <div>
          <div className="font-display font-semibold leading-tight">LifeOS</div>
          <div className="text-[11px] ink-muted font-mono">student dashboard</div>
        </div>
      </div>

      <nav className="glass rounded-2xl p-2 flex-1 flex flex-col gap-1">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                isActive ? "text-white" : "ink-muted hover:text-current hover:bg-white/5"
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-0 rounded-xl"
                    style={{ backgroundImage: "linear-gradient(90deg, rgba(124,108,255,0.25), rgba(76,211,194,0.18))" }}
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                <Icon size={17} className="relative z-10" />
                <span className="relative z-10">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <NavLink to="/profile" className="glass rounded-2xl p-4 flex items-center gap-3 hover:bg-white/[0.06] transition-colors">
        <ProgressRing progress={xpPct} size={44} strokeWidth={4}>
          <div className="w-8 h-8 rounded-full aurora-ring flex items-center justify-center">
            <User size={14} className="text-white" />
          </div>
        </ProgressRing>
        <div className="min-w-0">
          <div className="text-sm font-medium truncate">{profile.name}</div>
          <div className="text-[11px] ink-muted flex items-center gap-1">
            <Flame size={11} className="text-[var(--color-amber)]" /> {profile.streak}d · Lvl {profile.level}
          </div>
        </div>
      </NavLink>
    </aside>
  );
}
