import { format } from "date-fns";
import { motion } from "framer-motion";
import { CheckCircle2, Circle, Flame, Quote, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { useAppState } from "../context/AppStateContext";
import GlassCard from "../components/ui/GlassCard";
import ProgressRing from "../components/ui/ProgressRing";
import { Chip, Dot } from "../components/ui/Chip";
import { completionRate, greeting, priorityColor, tasksDueToday } from "../utils/helpers";

export default function Dashboard() {
  const { tasks, habits, profile, quoteOfDay, updateTask } = useAppState();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const due = tasksDueToday(tasks);
  const rate = completionRate(tasks);
  const habitsPct = Math.round(
    (habits.filter((h) => h.history.includes(format(new Date(), "yyyy-MM-dd"))).length / habits.length) * 100
  );

  const upcoming = [...tasks]
    .filter((t) => t.status !== "Completed" && t.status !== "Cancelled")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Greeting hero */}
      <GlassCard strong className="relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full aurora-ring opacity-20 blur-3xl pointer-events-none" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-semibold">
              {greeting(now.getHours())}, <span className="aurora-text">{profile.name}</span>
            </h1>
            <p className="ink-muted text-sm mt-1 flex items-center gap-2 font-mono">
              {format(now, "EEEE, MMM d")} · {format(now, "h:mm:ss a")}
            </p>
            <div className="flex items-center gap-2 mt-3 text-sm ink-muted">
              <Quote size={14} />
              <span className="italic">{quoteOfDay}</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <ProgressRing progress={rate} size={88}>
              <div className="text-center">
                <div className="font-display font-bold text-lg">{rate}%</div>
                <div className="text-[10px] ink-muted">today</div>
              </div>
            </ProgressRing>
            <div className="text-center">
              <div className="flex items-center gap-1 justify-center text-[var(--color-amber)] font-display font-bold text-xl">
                <Flame size={18} /> {profile.streak}
              </div>
              <div className="text-[10px] ink-muted">day streak</div>
            </div>
          </div>
        </div>
      </GlassCard>

      <div className="grid md:grid-cols-3 gap-5">
        {/* Today's focus */}
        <GlassCard delay={0.05} className="md:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-semibold">Today's focus</h2>
            <span className="text-xs ink-muted">{due.length} due today</span>
          </div>
          <div className="space-y-2">
            {due.length === 0 && <p className="text-sm ink-muted py-6 text-center">Nothing due today — plan something in Tasks.</p>}
            {due.map((t, i) => (
              <motion.button
                key={t.id}
                onClick={() => updateTask(t.id, { status: t.status === "Completed" ? "Pending" : "Completed" })}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 * i }}
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 transition-colors text-left"
              >
                {t.status === "Completed" ? (
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                ) : (
                  <Circle size={18} className="ink-muted shrink-0" />
                )}
                <span className={`flex-1 text-sm truncate ${t.status === "Completed" ? "line-through ink-muted" : ""}`}>
                  {t.title}
                </span>
                <Chip color={priorityColor[t.priority]}>{t.priority}</Chip>
              </motion.button>
            ))}
          </div>
        </GlassCard>

        {/* Habits today */}
        <GlassCard delay={0.1}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-semibold">Habits</h2>
            <span className="text-xs ink-muted">{habitsPct}%</span>
          </div>
          <div className="space-y-2">
            {habits.map((h) => {
              const done = h.history.includes(format(new Date(), "yyyy-MM-dd"));
              return (
                <div key={h.id} className="flex items-center gap-2 text-sm">
                  <span>{h.emoji}</span>
                  <span className="flex-1 truncate">{h.name}</span>
                  <Dot color={done ? "#22c55e" : "#3f3f46"} />
                </div>
              );
            })}
          </div>
        </GlassCard>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        <GlassCard delay={0.15} className="md:col-span-2">
          <h2 className="font-display font-semibold mb-3 flex items-center gap-2">
            <TrendingUp size={16} className="text-[var(--color-cyan)]" /> Upcoming deadlines
          </h2>
          <div className="space-y-2">
            {upcoming.map((t) => (
              <div key={t.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/[0.03]">
                <Chip color={priorityColor[t.priority]}>{t.category}</Chip>
                <span className="flex-1 text-sm truncate">{t.title}</span>
                <span className="text-xs ink-muted font-mono">{format(new Date(t.dueDate), "MMM d")}</span>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard delay={0.2}>
          <h2 className="font-display font-semibold mb-3">This week</h2>
          <div className="space-y-3 text-sm">
            <Row label="Tasks completed" value={tasks.filter((t) => t.status === "Completed").length} />
            <Row label="In progress" value={tasks.filter((t) => t.status === "In Progress").length} />
            <Row label="Habits logged" value={habits.reduce((a, h) => a + h.history.length, 0)} />
            <Row label="XP earned" value={profile.xp} />
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="ink-muted">{label}</span>
      <span className="font-mono font-medium">{value}</span>
    </div>
  );
}
