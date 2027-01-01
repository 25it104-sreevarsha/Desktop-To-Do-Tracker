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
        className="w-full max-w-[300px] glass rounded-3xl p-3 border border-white/12 shadow-xl space-y-2"
        style={{ opacity: settings.widgetOpacity }}
      >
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
            if (r.kind === "counter" && r.targetCount > 1) {
              return (
                <motion.div
                  key={r.id}
                  layout
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 18, height: 0, paddingTop: 0, paddingBottom: 0 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-2xl bg-gradient-to-br from-[#0d0a1e]/90 to-[#1c113c]/90 border border-violet-400/60 shadow-[0_0_16px_-6px_rgba(139,92,246,0.65)] px-3 py-2.5 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm shrink-0">{r.emoji}</span>
                    <span className="flex-1 text-[13px] font-medium truncate">{r.title}</span>
                    <span className="text-[10px] font-mono ink-muted">
                      {prog}/{r.targetCount}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 pl-6">
                    {Array.from({ length: r.targetCount }).map((_, idx) => {
                      const checked = idx < prog;
                      return (
                        <button
                          key={idx}
                          onClick={() => {
                            const delta = checked ? -1 : 1;
                            incrementRoutine(r.id, delta);
                          }}
                          title={`Problem ${idx + 1}`}
                          className="w-6 h-6 rounded-lg border flex items-center justify-center text-[11px] font-bold transition-colors"
                          style={{
                            borderColor: checked ? ACCENT_COLORS[r.color] : "rgba(255,255,255,0.28)",
                            backgroundColor: checked ? ACCENT_COLORS[r.color] : "rgba(255,255,255,0.06)",
                            color: checked ? "#fff" : "transparent",
                          }}
                        >
                          ✓
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              );
            }
            return (
              <motion.button
                key={r.id}
                layout
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 18, height: 0, paddingTop: 0, paddingBottom: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => toggleRoutineComplete(r.id)}
                className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-gradient-to-br from-[#0d0a1e]/90 to-[#1c113c]/90 hover:from-[#1a1238]/95 hover:to-[#2b1858]/95 border border-violet-400/55 shadow-[0_0_16px_-6px_rgba(139,92,246,0.6)] transition-colors"
              >
                <Circle size={15} className="shrink-0" style={{ color: ACCENT_COLORS[r.color] }} />
                <span className="text-sm shrink-0">{r.emoji}</span>
                <span className="flex-1 text-[13px] font-medium truncate">{r.title}</span>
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
