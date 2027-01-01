import { format } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import {
  AppWindow,
  BookOpen,
  CheckCircle2,
  Circle,
  ExternalLink,
  Flame,
  Minus,
  Play,
  Plus,
  Quote,
  Sparkles,
  TrendingUp,
  Tv,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Chip, Dot } from "../components/ui/Chip";
import GlassCard from "../components/ui/GlassCard";
import ProgressRing from "../components/ui/ProgressRing";
import { useAppState } from "../context/AppStateContext";
import { ACCENT_COLORS } from "../utils/constants";
import {
  formatShortDate,
  getRoutineProgress,
  greeting,
  isRoutineDone,
  isSubjectDoneToday,
  openMiniWidgetPopup,
  priorityColor,
  safeExternalUrl,
  tasksDueToday,
  isDueOnLogicalToday,
} from "../utils/helpers";

export default function Dashboard() {
  const navigate = useNavigate();
  const {
    logicalToday,
    tasks,
    routines,
    courseOfDay,
    subjectOfDay,
    habits,
    profile,
    quoteOfDay,
    toggleTaskComplete,
    incrementRoutine,
    toggleRoutineComplete,
    toggleCourseDoneToday,
    toggleSubjectDoneToday,
    toggleHabitToday,
  } = useAppState();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const due = tasksDueToday(tasks, logicalToday);
  const completedTodayTasks = tasks.filter(
    (t) => isDueOnLogicalToday(t.dueDate, logicalToday) && t.status === "Completed"
  );
  const totalTodayTasks = due.length + completedTodayTasks.length;

  const mandatoryRoutines = routines.filter((r) => r.mandatory);
  const remainingRoutines = routines.filter((r) => !isRoutineDone(r, logicalToday));
  const doneRoutinesCount = routines.length - remainingRoutines.length;

  const courseDone = courseOfDay?.completedDay === logicalToday;
  const subDone = isSubjectDoneToday(subjectOfDay, logicalToday);

  // Accurate "today" completion % combining routines + course + subject + today's tasks
  const totalTodayItems =
    routines.length + (courseOfDay ? 1 : 0) + (subjectOfDay ? 1 : 0) + totalTodayTasks;
  const doneTodayItems =
    doneRoutinesCount +
    (courseOfDay && courseDone ? 1 : 0) +
    (subjectOfDay && subDone ? 1 : 0) +
    completedTodayTasks.length;
  const todayRate = totalTodayItems === 0 ? 100 : Math.round((doneTodayItems / totalTodayItems) * 100);
  const remainingTotal = totalTodayItems - doneTodayItems;

  const habitsPct = habits.length
    ? Math.round((habits.filter((h) => h.history.includes(logicalToday)).length / habits.length) * 100)
    : 0;

  const upcoming = [...tasks]
    .filter((t) => t.status !== "Completed" && t.status !== "Cancelled")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  const courseUrl = safeExternalUrl(courseOfDay?.url);

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Greeting hero */}
      <GlassCard strong hover={false} className="relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full aurora-ring opacity-20 blur-3xl pointer-events-none" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-display text-2xl md:text-3xl font-semibold">
              {greeting(now.getHours())}, <span className="aurora-text">{profile.name}</span>
            </h1>
            <p className="ink-muted text-sm flex items-center gap-2 font-mono">
              {format(now, "EEEE, MMM d")} · {format(now, "h:mm:ss a")}
            </p>
            <div className="flex items-center gap-2 text-sm ink-muted">
              <Quote size={14} className="shrink-0" />
              <span className="italic">{quoteOfDay}</span>
            </div>
            <div className="pt-1 flex flex-wrap gap-2">
              <button
                onClick={openMiniWidgetPopup}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 transition-colors"
              >
                <AppWindow size={14} className="text-[var(--color-cyan)]" /> Pop out Desktop Widget
              </button>
              <Link
                to="/routines"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs ink-muted hover:text-current hover:bg-white/[0.06] border border-white/10 transition-colors"
              >
                Manage Routines & Timetable
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-5">
            <ProgressRing progress={todayRate} size={92}>
              <div className="text-center">
                <div className="font-display font-bold text-lg">{todayRate}%</div>
                <div className="text-[10px] ink-muted">today</div>
              </div>
            </ProgressRing>
            <div className="text-center space-y-1">
              <div className="flex items-center gap-1 justify-center text-[var(--color-amber)] font-display font-bold text-xl">
                <Flame size={18} /> {profile.streak}
              </div>
              <div className="text-[10px] ink-muted">day streak</div>
              <div className="text-[10px] font-mono ink-muted">{remainingTotal} left</div>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Daily Essentials: Mandatory Routines + Subject of the Day + Course of the Day */}
      <div className="grid md:grid-cols-3 gap-5">
        <GlassCard delay={0.04} hover={false} className="md:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-semibold">Daily Non-Negotiables</h2>
            <span className="text-xs ink-muted font-mono">
              {doneRoutinesCount}/{routines.length} done · {mandatoryRoutines.length} mandatory
            </span>
          </div>
          <div className="space-y-2">
            {remainingRoutines.length === 0 && routines.length > 0 && (
              <div className="py-5 text-center text-sm text-emerald-400 flex items-center justify-center gap-2">
                <Sparkles size={16} /> All daily routines completed!
              </div>
            )}
            <AnimatePresence initial={false}>
              {remainingRoutines.map((r) => {
                const prog = getRoutineProgress(r, logicalToday);
                return (
                  <motion.div
                    key={r.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 18, height: 0 }}
                    transition={{ duration: 0.22 }}
                    className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/5 hover:border-white/10 transition-colors"
                  >
                    <button onClick={() => toggleRoutineComplete(r.id)} className="shrink-0">
                      <Circle size={18} className="ink-muted hover:text-[var(--color-cyan)]" />
                    </button>
                    <span className="text-lg">{r.emoji}</span>
                    <div className="flex-1 min-w-[140px]">
                      <div className="text-sm font-medium">{r.title}</div>
                      {r.kind === "counter" && (
                        <div className="flex items-center gap-1 mt-1">
                          {Array.from({ length: r.targetCount }).map((_, idx) => (
                            <span
                              key={idx}
                              className="h-1.5 w-6 rounded-full"
                              style={{
                                backgroundColor: idx < prog ? ACCENT_COLORS[r.color] : "rgba(255,255,255,0.09)",
                              }}
                            />
                          ))}
                          <span className="text-[10px] font-mono ink-muted ml-1">
                            {prog}/{r.targetCount} {r.unitLabel}
                          </span>
                        </div>
                      )}
                      {r.kind === "timed" && r.durationMinutes && (
                        <div className="text-[11px] font-mono ink-muted">{r.durationMinutes} min mandatory daily</div>
                      )}
                    </div>

                    {r.kind === "counter" && (
                      <div className="flex items-center gap-1 glass rounded-lg p-0.5">
                        <button
                          onClick={() => incrementRoutine(r.id, -1)}
                          disabled={prog <= 0}
                          className="p-1 rounded hover:bg-white/10 disabled:opacity-30"
                        >
                          <Minus size={12} />
                        </button>
                        <button
                          onClick={() => incrementRoutine(r.id, 1)}
                          className="px-2 py-0.5 rounded text-xs font-mono text-[var(--color-cyan)] hover:bg-white/10"
                        >
                          +1
                        </button>
                      </div>
                    )}

                    {r.kind === "timed" && r.durationMinutes && (
                      <button
                        onClick={() => navigate(`/pomodoro?routine=${r.id}&minutes=${r.durationMinutes}`)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-white/[0.06] hover:bg-white/10"
                      >
                        <Play size={11} /> Start
                      </button>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </GlassCard>

        {/* Subject of the Day + Course of the Day */}
        <div className="space-y-4">
          <GlassCard delay={0.07} hover={false} className="!p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono uppercase tracking-wide ink-muted flex items-center gap-1.5">
                <BookOpen size={13} className="text-[var(--color-amber)]" /> Subject of the Day
              </span>
              <Link to="/routines" className="text-[11px] ink-muted hover:text-current">
                Edit
              </Link>
            </div>
            {subjectOfDay && !subDone ? (
              <button
                onClick={() => toggleSubjectDoneToday(subjectOfDay.id)}
                className="w-full flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition-colors"
              >
                <Circle size={17} className="ink-muted shrink-0" />
                <span className="text-xl">{subjectOfDay.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{subjectOfDay.name}</div>
                  {subjectOfDay.topics && <div className="text-[11px] ink-muted truncate">{subjectOfDay.topics}</div>}
                </div>
              </button>
            ) : (
              <div className="text-xs text-emerald-400 py-2 flex items-center gap-1.5">
                <CheckCircle2 size={14} /> {subjectOfDay ? `${subjectOfDay.name} done today!` : "Add subjects in Routines."}
              </div>
            )}
          </GlassCard>

          <GlassCard delay={0.1} hover={false} className="!p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono uppercase tracking-wide ink-muted flex items-center gap-1.5">
                <Tv size={13} className="text-[var(--color-cyan)]" /> Course of the Day
              </span>
              <Link to="/routines" className="text-[11px] ink-muted hover:text-current">
                Change
              </Link>
            </div>
            {courseOfDay && !courseDone ? (
              <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
                <button onClick={() => toggleCourseDoneToday(courseOfDay.id)} className="shrink-0">
                  <Circle size={17} className="ink-muted hover:text-[var(--color-cyan)]" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium truncate">{courseOfDay.title}</div>
                  <div className="text-[10px] font-mono ink-muted">{courseOfDay.platform}</div>
                </div>
                {courseUrl && (
                  <a
                    href={courseUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/10 shrink-0"
                    title="Open video/course"
                  >
                    <ExternalLink size={13} />
                  </a>
                )}
              </div>
            ) : (
              <div className="text-xs text-emerald-400 py-2 flex items-center gap-1.5">
                <CheckCircle2 size={14} /> {courseOfDay ? "Video watched today!" : "Pick a video in Routines."}
              </div>
            )}
          </GlassCard>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {/* Today's focus tasks (remaining only) */}
        <GlassCard delay={0.12} hover={false} className="md:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-semibold">Today's remaining tasks</h2>
            <span className="text-xs ink-muted font-mono">{due.length} left</span>
          </div>
          <div className="space-y-2">
            {due.length === 0 && (
              <p className="text-sm ink-muted py-6 text-center">
                All today's tasks cleared! Add more in{" "}
                <Link to="/tasks" className="text-[var(--color-cyan)] hover:underline">
                  Tasks
                </Link>
                .
              </p>
            )}
            <AnimatePresence initial={false}>
              {due.map((t) => (
                <motion.button
                  key={t.id}
                  layout
                  onClick={() => toggleTaskComplete(t.id)}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20, height: 0 }}
                  transition={{ duration: 0.22 }}
                  className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 transition-colors text-left"
                >
                  <Circle size={18} className="ink-muted shrink-0" />
                  <span className="flex-1 text-sm truncate">{t.title}</span>
                  <Chip>{t.category}</Chip>
                  <Chip color={priorityColor[t.priority]}>{t.priority}</Chip>
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        </GlassCard>

        {/* Habits today (now interactive!) */}
        <GlassCard delay={0.15} hover={false}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-semibold">Habits</h2>
            <span className="text-xs ink-muted font-mono">{habitsPct}%</span>
          </div>
          <div className="space-y-1.5">
            {habits.map((h) => {
              const done = h.history.includes(logicalToday);
              return (
                <button
                  key={h.id}
                  onClick={() => toggleHabitToday(h.id)}
                  className="w-full flex items-center gap-2.5 text-sm p-2 rounded-xl hover:bg-white/[0.05] transition-colors text-left"
                >
                  <span>{h.emoji}</span>
                  <span className={`flex-1 truncate ${done ? "line-through ink-muted" : ""}`}>{h.name}</span>
                  <Dot color={done ? "#22c55e" : "#3f3f46"} />
                </button>
              );
            })}
          </div>
        </GlassCard>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        <GlassCard delay={0.18} hover={false} className="md:col-span-2">
          <h2 className="font-display font-semibold mb-3 flex items-center gap-2">
            <TrendingUp size={16} className="text-[var(--color-cyan)]" /> Upcoming deadlines
          </h2>
          <div className="space-y-2">
            {upcoming.map((t) => (
              <div key={t.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/[0.03]">
                <Chip color={priorityColor[t.priority]}>{t.category}</Chip>
                <span className="flex-1 text-sm truncate">{t.title}</span>
                <span className="text-xs ink-muted font-mono">{formatShortDate(t.dueDate)}</span>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard delay={0.2} hover={false}>
          <h2 className="font-display font-semibold mb-3">Snapshot</h2>
          <div className="space-y-3 text-sm">
            <Row label="Tasks completed" value={tasks.filter((t) => t.status === "Completed").length} />
            <Row label="In progress" value={tasks.filter((t) => t.status === "In Progress").length} />
            <Row label="Routines done today" value={doneRoutinesCount} />
            <Row label="XP" value={profile.xp} />
          </div>
          <Link
            to="/tasks"
            className="mt-4 w-full inline-flex items-center justify-center gap-1.5 text-xs py-2 rounded-xl border border-white/10 hover:bg-white/[0.05] transition-colors"
          >
            <Plus size={13} /> Add task
          </Link>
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
