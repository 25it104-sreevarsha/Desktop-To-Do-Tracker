import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Circle, ExternalLink, Sparkles, Tv } from "lucide-react";
import { useEffect } from "react";
import UndoToast from "../components/ui/UndoToast";
import { useAppState } from "../context/AppStateContext";
import { ACCENT_COLORS } from "../utils/constants";
import {
  getRoutineProgress,
  isRoutineDone,
  isSubjectDoneToday,
  priorityColor,
  safeExternalUrl,
  tasksDueToday,
} from "../utils/helpers";

/**
 * Minimal read-and-tick sticky-note preview route (#/widget).
 * For true borderless, bottom-most (desktop wallpaper layer), auto-shrinking Windows behavior,
 * use Launch LifeOS Widget.bat (native WPF widget synced via lifeos-data.json).
 */
export default function DesktopWidget() {
  const {
    logicalToday,
    routines,
    courseOfDay,
    subjectOfDay,
    tasks,
    settings,
    toggleTaskComplete,
    toggleRoutineComplete,
    incrementRoutine,
    toggleCourseDoneToday,
    toggleSubjectDoneToday,
  } = useAppState();

  useEffect(() => {
    document.title = "LifeOS Sticky Note";
  }, []);

  const remainingRoutines = routines.filter((r) => !isRoutineDone(r, logicalToday));
  const courseDone = courseOfDay?.completedDay === logicalToday;
  const subDone = isSubjectDoneToday(subjectOfDay, logicalToday);
  const dueTasks = tasksDueToday(tasks, logicalToday);

  const remainingCount =
    remainingRoutines.length +
    (courseOfDay && !courseDone ? 1 : 0) +
    (subjectOfDay && !subDone ? 1 : 0) +
    dueTasks.length;

  const courseUrl = safeExternalUrl(courseOfDay?.url);

  return (
    <div className="app-bg min-h-screen w-full p-4 flex items-start justify-center font-body">
      <motion.div
        layout
        className="w-full max-w-[320px] glass-strong rounded-3xl p-4 border border-white/12 shadow-2xl space-y-2.5"
        style={{ opacity: settings.widgetOpacity }}
      >
        <div className="flex items-center justify-between px-1 pb-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full aurora-ring" />
            <span className="font-display font-semibold text-xs tracking-wide uppercase">
              Today
            </span>
          </div>
          <span className="font-mono text-[11px] ink-muted">
            {remainingCount === 0 ? "done" : `${remainingCount} left`}
          </span>
        </div>

        <AnimatePresence initial={false}>
          {remainingCount === 0 && (
            <motion.div
              key="all-done"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="py-3 flex items-center justify-center gap-2 text-xs text-emerald-400"
            >
              <Sparkles size={14} /> All done for today
            </motion.div>
          )}

          {remainingRoutines.map((r) => {
            const prog = getRoutineProgress(r, logicalToday);
            return (
              <motion.button
                key={r.id}
                layout
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 18, height: 0, paddingTop: 0, paddingBottom: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => (r.kind === "counter" ? incrementRoutine(r.id, 1) : toggleRoutineComplete(r.id))}
                className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] transition-colors"
              >
                <Circle size={15} className="shrink-0" style={{ color: ACCENT_COLORS[r.color] }} />
                <span className="text-sm shrink-0">{r.emoji}</span>
                <span className="flex-1 text-[13px] font-medium truncate">{r.title}</span>
                {r.kind === "counter" && (
                  <span className="text-[10px] font-mono ink-muted">
                    {prog}/{r.targetCount}
                  </span>
                )}
              </motion.button>
            );
          })}

          {subjectOfDay && !subDone && (
            <motion.button
              key={`sub_${subjectOfDay.id}`}
              layout
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 18, height: 0 }}
              onClick={() => toggleSubjectDoneToday(subjectOfDay.id)}
              className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-[var(--color-amber)]/[0.07] hover:bg-[var(--color-amber)]/[0.12] border border-[var(--color-amber)]/25 transition-colors"
            >
              <Circle size={15} className="text-[var(--color-amber)] shrink-0" />
              <BookOpen size={13} className="text-[var(--color-amber)] shrink-0" />
              <span className="flex-1 text-[13px] font-medium truncate">
                {subjectOfDay.emoji} {subjectOfDay.name}
              </span>
            </motion.button>
          )}

          {courseOfDay && !courseDone && (
            <motion.div
              key={`crs_${courseOfDay.id}`}
              layout
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 18, height: 0 }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-[var(--color-cyan)]/[0.07] hover:bg-[var(--color-cyan)]/[0.12] border border-[var(--color-cyan)]/25 transition-colors"
            >
              <button onClick={() => toggleCourseDoneToday(courseOfDay.id)} className="shrink-0">
                <Circle size={15} className="text-[var(--color-cyan)]" />
              </button>
              <Tv size={13} className="text-[var(--color-cyan)] shrink-0" />
              <span className="flex-1 text-[13px] font-medium truncate">{courseOfDay.title}</span>
              {courseUrl && (
                <a href={courseUrl} target="_blank" rel="noreferrer" className="ink-muted hover:text-current">
                  <ExternalLink size={12} />
                </a>
              )}
            </motion.div>
          )}

          {dueTasks.map((t) => (
            <motion.button
              key={t.id}
              layout
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 18, height: 0 }}
              onClick={() => toggleTaskComplete(t.id)}
              className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.06] transition-colors"
            >
              <Circle size={15} className="ink-muted shrink-0" />
              <span className="flex-1 text-[13px] truncate">{t.title}</span>
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: priorityColor[t.priority] }}
              />
            </motion.button>
          ))}
        </AnimatePresence>
      </motion.div>
      <UndoToast />
    </div>
  );
}
