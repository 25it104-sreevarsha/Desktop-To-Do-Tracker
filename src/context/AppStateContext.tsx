import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type {
  AppSettings,
  CourseItem,
  Habit,
  LeetcodeProblem,
  Note,
  Profile,
  Routine,
  SubjectEntry,
  Task,
  TimetableMode,
  TimetableState,
  UndoEntry,
} from "../types";
import { STORAGE_KEY, SYNC_CHANNEL } from "../utils/constants";
import { getLogicalToday, getSubjectOfDay, isSubjectDoneToday } from "../utils/helpers";
import {
  nextId,
  quotes,
  seedCourses,
  seedHabits,
  seedLeetcode,
  seedNotes,
  seedProfile,
  seedRoutines,
  seedSettings,
  seedTasks,
  seedTimetable,
} from "../utils/mockData";

export interface PersistedState {
  version: 2;
  updatedAt: number;
  tasks: Task[];
  routines: Routine[];
  courses: CourseItem[];
  timetable: TimetableState;
  habits: Habit[];
  leetcode: LeetcodeProblem[];
  notes: Note[];
  profile: Profile;
  settings: AppSettings;
}

function createDefaultState(): PersistedState {
  return {
    version: 2,
    updatedAt: Date.now(),
    tasks: seedTasks,
    routines: seedRoutines,
    courses: seedCourses,
    timetable: seedTimetable,
    habits: seedHabits,
    leetcode: seedLeetcode,
    notes: seedNotes,
    profile: seedProfile,
    settings: seedSettings,
  };
}

function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const defaults = createDefaultState();
    return {
      version: 2,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : defaults.tasks,
      routines: Array.isArray(parsed.routines) ? parsed.routines : defaults.routines,
      courses: Array.isArray(parsed.courses) ? parsed.courses : defaults.courses,
      timetable:
        parsed.timetable && Array.isArray(parsed.timetable.subjects)
          ? {
              mode: parsed.timetable.mode === "weekday" ? "weekday" : "sequence",
              subjects: parsed.timetable.subjects,
              sequenceIndex: typeof parsed.timetable.sequenceIndex === "number" ? parsed.timetable.sequenceIndex : 0,
              lastAdvancedDay: parsed.timetable.lastAdvancedDay,
            }
          : defaults.timetable,
      habits: Array.isArray(parsed.habits) ? parsed.habits : defaults.habits,
      leetcode: Array.isArray(parsed.leetcode) ? parsed.leetcode : defaults.leetcode,
      notes: Array.isArray(parsed.notes) ? parsed.notes : defaults.notes,
      profile: parsed.profile ? { ...defaults.profile, ...parsed.profile } : defaults.profile,
      settings: parsed.settings ? { ...defaults.settings, ...parsed.settings } : defaults.settings,
    };
  } catch {
    return createDefaultState();
  }
}

function applyXp(profile: Profile, amount: number): Profile {
  if (amount <= 0) return profile;
  let xp = profile.xp + amount;
  let level = profile.level;
  let xpToNext = profile.xpToNext;
  while (xp >= xpToNext) {
    xp -= xpToNext;
    level += 1;
    xpToNext = Math.round(xpToNext * 1.15);
  }
  return { ...profile, xp, level, xpToNext };
}

interface AppStateCtx {
  logicalToday: string;

  tasks: Task[];
  addTask: (t: Omit<Task, "id" | "createdAt">) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  toggleTaskComplete: (id: string) => void;
  deleteTask: (id: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;

  routines: Routine[];
  addRoutine: (r: Omit<Routine, "id" | "progressByDay">) => void;
  updateRoutine: (id: string, patch: Partial<Routine>) => void;
  deleteRoutine: (id: string) => void;
  incrementRoutine: (id: string, delta?: number) => void;
  toggleRoutineComplete: (id: string) => void;

  courses: CourseItem[];
  courseOfDay: CourseItem | null;
  addCourse: (c: Omit<CourseItem, "id">, pinToday?: boolean) => void;
  updateCourse: (id: string, patch: Partial<CourseItem>) => void;
  deleteCourse: (id: string) => void;
  pinCourseForToday: (id: string) => void;
  toggleCourseDoneToday: (id: string) => void;

  timetable: TimetableState;
  subjectOfDay: SubjectEntry | null;
  setTimetableMode: (mode: TimetableMode) => void;
  addSubject: (s: Omit<SubjectEntry, "id" | "completedDays">) => void;
  updateSubject: (id: string, patch: Partial<SubjectEntry>) => void;
  deleteSubject: (id: string) => void;
  moveSubject: (id: string, dir: -1 | 1) => void;
  toggleSubjectDoneToday: (id?: string) => void;
  advanceSequenceNow: () => void;

  habits: Habit[];
  toggleHabitToday: (id: string) => void;

  leetcode: LeetcodeProblem[];
  addLeetcode: (p: Omit<LeetcodeProblem, "id">) => void;

  notes: Note[];
  addNote: (n: Omit<Note, "id" | "updatedAt">) => void;
  deleteNote: (id: string) => void;

  profile: Profile;
  addXp: (amount: number) => void;

  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;

  exportSnapshot: () => string;
  importSnapshot: (json: string) => { ok: boolean; error?: string };
  resetDemoData: () => void;

  undoToast: UndoEntry | null;
  dismissUndo: () => void;
  triggerUndo: () => void;

  quoteOfDay: string;
}

const Ctx = createContext<AppStateCtx | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadPersistedState);
  const [undoToast, setUndoToast] = useState<UndoEntry | null>(null);
  const [clockTick, setClockTick] = useState(0);
  const undoTimerRef = useRef<number | null>(null);
  const suppressBroadcastRef = useRef(false);
  const suppressFilePushRef = useRef(false);
  const fileSyncAvailableRef = useRef<boolean | null>(null);
  const lastUpdatedAtRef = useRef<number>(state.updatedAt);
  const channelRef = useRef<BroadcastChannel | null>(null);

  // Re-check logical day rollover every minute
  useEffect(() => {
    const id = window.setInterval(() => setClockTick((t) => t + 1), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const logicalToday = useMemo(
    () => getLogicalToday(state.settings.dayStartHour, new Date()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.settings.dayStartHour, clockTick]
  );

  // Persist to localStorage, broadcast to sibling windows, and sync to local lifeos-data.json
  useEffect(() => {
    lastUpdatedAtRef.current = state.updatedAt;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
    if (!suppressBroadcastRef.current && channelRef.current) {
      channelRef.current.postMessage({ type: "STATE_SYNC", updatedAt: state.updatedAt, state });
    }
    if (!suppressFilePushRef.current && fileSyncAvailableRef.current === true) {
      fetch("/api/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state),
      }).catch(() => {
        // ignore transient errors
      });
    }
    suppressBroadcastRef.current = false;
    suppressFilePushRef.current = false;
  }, [state]);

  // Two-way sync with local lifeos-data.json (shared with the native Windows Desktop Sticky Note)
  useEffect(() => {
    let cancelled = false;

    async function hydrateFromDisk() {
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        const ct = res.headers.get("content-type") || "";
        if (res.status === 404 && ct.includes("application/json")) {
          // Local sync endpoint exists, file not created yet — seed it now!
          fileSyncAvailableRef.current = true;
          await fetch("/api/state", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(state),
          });
          return;
        }
        if (!res.ok || !ct.includes("application/json")) {
          // Deployed statically (no local sync endpoint)
          fileSyncAvailableRef.current = false;
          return;
        }
        const incoming = (await res.json()) as Partial<PersistedState>;
        fileSyncAvailableRef.current = true;
        if (!cancelled && incoming && typeof incoming.updatedAt === "number" && incoming.updatedAt > lastUpdatedAtRef.current && Array.isArray(incoming.tasks)) {
          suppressFilePushRef.current = true;
          suppressBroadcastRef.current = false;
          setState(incoming as PersistedState);
        } else if (!cancelled && incoming && typeof incoming.updatedAt === "number" && incoming.updatedAt < lastUpdatedAtRef.current) {
          await fetch("/api/state", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(state),
          });
        }
      } catch {
        fileSyncAvailableRef.current = false;
      }
    }

    hydrateFromDisk();

    const pollId = window.setInterval(async () => {
      if (fileSyncAvailableRef.current !== true || cancelled) return;
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        if (!res.ok) return;
        const incoming = (await res.json()) as Partial<PersistedState>;
        if (
          !cancelled &&
          incoming &&
          typeof incoming.updatedAt === "number" &&
          incoming.updatedAt > lastUpdatedAtRef.current &&
          Array.isArray(incoming.tasks)
        ) {
          suppressFilePushRef.current = true;
          setState(incoming as PersistedState);
        }
      } catch {
        // ignore transient poll error
      }
    }, 1500);

    return () => {
      cancelled = true;
      window.clearInterval(pollId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Listen for sync messages from other windows/tabs
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const incoming = JSON.parse(e.newValue) as PersistedState;
          suppressBroadcastRef.current = true;
          suppressFilePushRef.current = true;
          setState(incoming);
        } catch {
          // ignore malformed sync payloads
        }
      }
    };
    window.addEventListener("storage", onStorage);

    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(SYNC_CHANNEL);
      channelRef.current = ch;
      ch.onmessage = (ev) => {
        if (ev.data?.type === "STATE_SYNC" && ev.data?.state) {
          suppressBroadcastRef.current = true;
          suppressFilePushRef.current = true;
          setState(ev.data.state as PersistedState);
        }
      };
    }

    return () => {
      window.removeEventListener("storage", onStorage);
      if (channelRef.current) {
        channelRef.current.close();
        channelRef.current = null;
      }
    };
  }, []);

  // Auto-advance sequential timetable once per new logical day if yesterday's subject was completed
  useEffect(() => {
    setState((prev) => {
      if (prev.timetable.mode !== "sequence" || prev.timetable.subjects.length === 0) return prev;
      if (prev.timetable.lastAdvancedDay === logicalToday) return prev;
      const cur = prev.timetable.subjects[prev.timetable.sequenceIndex % prev.timetable.subjects.length];
      const completedEarlier = cur && cur.completedDays.some((d) => d < logicalToday);
      const completedToday = cur && cur.completedDays.includes(logicalToday);
      if (completedEarlier && !completedToday && prev.timetable.lastAdvancedDay) {
        return {
          ...prev,
          updatedAt: Date.now(),
          timetable: {
            ...prev.timetable,
            sequenceIndex: (prev.timetable.sequenceIndex + 1) % prev.timetable.subjects.length,
            lastAdvancedDay: logicalToday,
          },
        };
      }
      if (!prev.timetable.lastAdvancedDay) {
        return {
          ...prev,
          updatedAt: Date.now(),
          timetable: { ...prev.timetable, lastAdvancedDay: logicalToday },
        };
      }
      return prev;
    });
  }, [logicalToday]);

  const showUndo = useCallback((label: string, undo: () => void) => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setUndoToast({ id: nextId(), label, undo });
    undoTimerRef.current = window.setTimeout(() => {
      setUndoToast(null);
    }, 5000);
  }, []);

  const dismissUndo = useCallback(() => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setUndoToast(null);
  }, []);

  const triggerUndo = useCallback(() => {
    setUndoToast((cur) => {
      if (cur) cur.undo();
      return null;
    });
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
  }, []);

  const commit = useCallback((updater: (prev: PersistedState) => PersistedState) => {
    setState((prev) => {
      const next = updater(prev);
      return next === prev ? prev : { ...next, updatedAt: Date.now() };
    });
  }, []);

  const quoteOfDay = useMemo(() => quotes[new Date().getDate() % quotes.length], []);

  const courseOfDay = useMemo(() => {
    const pinnedToday = state.courses.find((c) => c.assignedDay === logicalToday);
    if (pinnedToday) return pinnedToday;
    const completedToday = state.courses.find((c) => c.completedDay === logicalToday);
    if (completedToday) return completedToday;
    return state.courses.find((c) => !c.completedDay) ?? null;
  }, [state.courses, logicalToday]);

  const subjectOfDay = useMemo(
    () => getSubjectOfDay(state.timetable, logicalToday),
    [state.timetable, logicalToday]
  );

  // ---- XP ----
  const addXp = useCallback(
    (amount: number) => commit((prev) => ({ ...prev, profile: applyXp(prev.profile, amount) })),
    [commit]
  );

  // ---- Tasks ----
  const addTask = useCallback(
    (t: Omit<Task, "id" | "createdAt">) => {
      commit((prev) => ({
        ...prev,
        tasks: [{ ...t, id: nextId(), createdAt: logicalToday }, ...prev.tasks],
      }));
    },
    [commit, logicalToday]
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<Task>) => {
      commit((prev) => {
        const existing = prev.tasks.find((t) => t.id === id);
        if (!existing) return prev;
        const wasCompleted = existing.status === "Completed";
        const tasks = prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t));
        const profile = patch.status === "Completed" && !wasCompleted ? applyXp(prev.profile, 25) : prev.profile;
        return { ...prev, tasks, profile };
      });
    },
    [commit]
  );

  const toggleTaskComplete = useCallback(
    (id: string) => {
      const existing = state.tasks.find((t) => t.id === id);
      if (!existing) return;
      const completing = existing.status !== "Completed";
      updateTask(id, { status: completing ? "Completed" : "Pending", progress: completing ? 100 : existing.progress === 100 ? 0 : existing.progress });
      if (completing) {
        showUndo(`Completed "${existing.title}"`, () => {
          updateTask(id, { status: existing.status, progress: existing.progress });
        });
      }
    },
    [state.tasks, updateTask, showUndo]
  );

  const deleteTask = useCallback(
    (id: string) => {
      const existing = state.tasks.find((t) => t.id === id);
      commit((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
      if (existing) {
        showUndo(`Deleted "${existing.title}"`, () => {
          commit((prev) => ({ ...prev, tasks: [existing, ...prev.tasks] }));
        });
      }
    },
    [commit, state.tasks, showUndo]
  );

  const toggleSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      commit((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => {
          if (t.id !== taskId) return t;
          const subtasks = t.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s));
          const progress = subtasks.length
            ? Math.round((subtasks.filter((s) => s.done).length / subtasks.length) * 100)
            : t.progress;
          return { ...t, subtasks, progress };
        }),
      }));
    },
    [commit]
  );

  // ---- Daily Routines ----
  const addRoutine = useCallback(
    (r: Omit<Routine, "id" | "progressByDay">) => {
      commit((prev) => ({
        ...prev,
        routines: [...prev.routines, { ...r, id: nextId(), progressByDay: {} }],
      }));
    },
    [commit]
  );

  const updateRoutine = useCallback(
    (id: string, patch: Partial<Routine>) => {
      commit((prev) => ({
        ...prev,
        routines: prev.routines.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      }));
    },
    [commit]
  );

  const deleteRoutine = useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, routines: prev.routines.filter((r) => r.id !== id) }));
    },
    [commit]
  );

  const incrementRoutine = useCallback(
    (id: string, delta = 1) => {
      const target = state.routines.find((r) => r.id === id);
      if (!target) return;
      const before = target.progressByDay[logicalToday] ?? 0;
      const after = Math.max(0, Math.min(target.targetCount, before + delta));
      if (after === before) return;

      commit((prev) => {
        const routines = prev.routines.map((r) => {
          if (r.id !== id) return r;
          return { ...r, progressByDay: { ...r.progressByDay, [logicalToday]: after } };
        });
        const justFinished = before < target.targetCount && after >= target.targetCount;
        const profile = justFinished ? applyXp(prev.profile, 30) : delta > 0 ? applyXp(prev.profile, 5) : prev.profile;
        return { ...prev, routines, profile };
      });

      if (before < target.targetCount && after >= target.targetCount) {
        showUndo(`Finished "${target.title}"`, () => {
          commit((prev) => ({
            ...prev,
            routines: prev.routines.map((r) =>
              r.id === id ? { ...r, progressByDay: { ...r.progressByDay, [logicalToday]: before } } : r
            ),
          }));
        });
      }
    },
    [commit, logicalToday, showUndo, state.routines]
  );

  const toggleRoutineComplete = useCallback(
    (id: string) => {
      const target = state.routines.find((r) => r.id === id);
      if (!target) return;
      const before = target.progressByDay[logicalToday] ?? 0;
      const done = before >= target.targetCount;
      const after = done ? 0 : target.targetCount;

      commit((prev) => {
        const routines = prev.routines.map((r) =>
          r.id === id ? { ...r, progressByDay: { ...r.progressByDay, [logicalToday]: after } } : r
        );
        const profile = !done ? applyXp(prev.profile, 25) : prev.profile;
        return { ...prev, routines, profile };
      });

      if (!done) {
        showUndo(`Completed "${target.title}"`, () => {
          commit((prev) => ({
            ...prev,
            routines: prev.routines.map((r) =>
              r.id === id ? { ...r, progressByDay: { ...r.progressByDay, [logicalToday]: before } } : r
            ),
          }));
        });
      }
    },
    [commit, logicalToday, showUndo, state.routines]
  );

  // ---- Course / Video of the Day ----
  const addCourse = useCallback(
    (c: Omit<CourseItem, "id">, pinToday = false) => {
      const item: CourseItem = {
        ...c,
        id: nextId(),
        assignedDay: pinToday ? logicalToday : c.assignedDay,
      };
      commit((prev) => ({
        ...prev,
        courses: pinToday
          ? [item, ...prev.courses.map((x) => (x.assignedDay === logicalToday ? { ...x, assignedDay: undefined } : x))]
          : [...prev.courses, item],
      }));
    },
    [commit, logicalToday]
  );

  const updateCourse = useCallback(
    (id: string, patch: Partial<CourseItem>) => {
      commit((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
    },
    [commit]
  );

  const deleteCourse = useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, courses: prev.courses.filter((c) => c.id !== id) }));
    },
    [commit]
  );

  const pinCourseForToday = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => {
          if (c.id === id) return { ...c, assignedDay: logicalToday, completedDay: undefined };
          if (c.assignedDay === logicalToday) return { ...c, assignedDay: undefined };
          return c;
        }),
      }));
    },
    [commit, logicalToday]
  );

  const toggleCourseDoneToday = useCallback(
    (id: string) => {
      const target = state.courses.find((c) => c.id === id);
      if (!target) return;
      const wasDone = target.completedDay === logicalToday;

      commit((prev) => {
        const courses = prev.courses.map((c) =>
          c.id === id
            ? { ...c, completedDay: wasDone ? undefined : logicalToday, assignedDay: c.assignedDay ?? logicalToday }
            : c
        );
        const profile = !wasDone ? applyXp(prev.profile, 20) : prev.profile;
        return { ...prev, courses, profile };
      });

      if (!wasDone) {
        showUndo(`Watched "${target.title}"`, () => {
          commit((prev) => ({
            ...prev,
            courses: prev.courses.map((c) => (c.id === id ? { ...c, completedDay: undefined } : c)),
          }));
        });
      }
    },
    [commit, logicalToday, showUndo, state.courses]
  );

  // ---- Subject Timetable ----
  const setTimetableMode = useCallback(
    (mode: TimetableMode) => {
      commit((prev) => ({ ...prev, timetable: { ...prev.timetable, mode } }));
    },
    [commit]
  );

  const addSubject = useCallback(
    (s: Omit<SubjectEntry, "id" | "completedDays">) => {
      commit((prev) => ({
        ...prev,
        timetable: {
          ...prev.timetable,
          subjects: [...prev.timetable.subjects, { ...s, id: nextId(), completedDays: [] }],
        },
      }));
    },
    [commit]
  );

  const updateSubject = useCallback(
    (id: string, patch: Partial<SubjectEntry>) => {
      commit((prev) => ({
        ...prev,
        timetable: {
          ...prev.timetable,
          subjects: prev.timetable.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        },
      }));
    },
    [commit]
  );

  const deleteSubject = useCallback(
    (id: string) => {
      commit((prev) => {
        const subjects = prev.timetable.subjects.filter((s) => s.id !== id);
        const sequenceIndex = subjects.length ? prev.timetable.sequenceIndex % subjects.length : 0;
        return { ...prev, timetable: { ...prev.timetable, subjects, sequenceIndex } };
      });
    },
    [commit]
  );

  const moveSubject = useCallback(
    (id: string, dir: -1 | 1) => {
      commit((prev) => {
        const list = [...prev.timetable.subjects];
        const idx = list.findIndex((s) => s.id === id);
        const targetIdx = idx + dir;
        if (idx < 0 || targetIdx < 0 || targetIdx >= list.length) return prev;
        [list[idx], list[targetIdx]] = [list[targetIdx], list[idx]];
        return { ...prev, timetable: { ...prev.timetable, subjects: list } };
      });
    },
    [commit]
  );

  const toggleSubjectDoneToday = useCallback(
    (id?: string) => {
      const target = id ? state.timetable.subjects.find((s) => s.id === id) : subjectOfDay;
      if (!target) return;
      const wasDone = isSubjectDoneToday(target, logicalToday);

      commit((prev) => {
        const subjects = prev.timetable.subjects.map((s) => {
          if (s.id !== target.id) return s;
          const completedDays = wasDone
            ? s.completedDays.filter((d) => d !== logicalToday)
            : [logicalToday, ...s.completedDays];
          return { ...s, completedDays };
        });
        const profile = !wasDone ? applyXp(prev.profile, 25) : prev.profile;
        return { ...prev, timetable: { ...prev.timetable, subjects }, profile };
      });

      if (!wasDone) {
        showUndo(`Finished subject "${target.name}"`, () => {
          commit((prev) => ({
            ...prev,
            timetable: {
              ...prev.timetable,
              subjects: prev.timetable.subjects.map((s) =>
                s.id === target.id ? { ...s, completedDays: s.completedDays.filter((d) => d !== logicalToday) } : s
              ),
            },
          }));
        });
      }
    },
    [commit, logicalToday, showUndo, state.timetable.subjects, subjectOfDay]
  );

  const advanceSequenceNow = useCallback(() => {
    commit((prev) => {
      if (prev.timetable.subjects.length === 0) return prev;
      return {
        ...prev,
        timetable: {
          ...prev.timetable,
          sequenceIndex: (prev.timetable.sequenceIndex + 1) % prev.timetable.subjects.length,
          lastAdvancedDay: logicalToday,
        },
      };
    });
  }, [commit, logicalToday]);

  // ---- Habits ----
  const toggleHabitToday = useCallback(
    (id: string) => {
      commit((prev) => {
        let gainedXp = false;
        const habits = prev.habits.map((h) => {
          if (h.id !== id) return h;
          const has = h.history.includes(logicalToday);
          if (!has) gainedXp = true;
          const history = has ? h.history.filter((d) => d !== logicalToday) : [logicalToday, ...h.history];
          return { ...h, history };
        });
        return { ...prev, habits, profile: gainedXp ? applyXp(prev.profile, 10) : prev.profile };
      });
    },
    [commit, logicalToday]
  );

  // ---- LeetCode (smart sync with daily LeetCode routine!) ----
  const addLeetcode = useCallback(
    (p: Omit<LeetcodeProblem, "id">) => {
      commit((prev) => {
        const xpGain = p.difficulty === "Hard" ? 30 : p.difficulty === "Medium" ? 20 : 10;
        const isTodaySolve = p.solvedAt === logicalToday;
        const routines = isTodaySolve
          ? prev.routines.map((r) => {
              if (r.autoLink !== "leetcode") return r;
              const cur = r.progressByDay[logicalToday] ?? 0;
              return {
                ...r,
                progressByDay: { ...r.progressByDay, [logicalToday]: Math.min(r.targetCount, cur + 1) },
              };
            })
          : prev.routines;
        return {
          ...prev,
          leetcode: [{ ...p, id: nextId() }, ...prev.leetcode],
          routines,
          profile: applyXp(prev.profile, xpGain),
        };
      });
    },
    [commit, logicalToday]
  );

  // ---- Notes ----
  const addNote = useCallback(
    (n: Omit<Note, "id" | "updatedAt">) => {
      commit((prev) => ({
        ...prev,
        notes: [{ ...n, id: nextId(), updatedAt: logicalToday }, ...prev.notes],
      }));
    },
    [commit, logicalToday]
  );

  const deleteNote = useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));
    },
    [commit]
  );

  // ---- Settings / Backup ----
  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      commit((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    },
    [commit]
  );

  const exportSnapshot = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const importSnapshot = useCallback((json: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(json) as Partial<PersistedState>;
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.tasks)) {
        return { ok: false, error: "Invalid LifeOS backup file (missing tasks array)." };
      }
      const defaults = createDefaultState();
      setState({
        version: 2,
        updatedAt: Date.now(),
        tasks: parsed.tasks,
        routines: Array.isArray(parsed.routines) ? parsed.routines : defaults.routines,
        courses: Array.isArray(parsed.courses) ? parsed.courses : defaults.courses,
        timetable: parsed.timetable && Array.isArray(parsed.timetable.subjects) ? parsed.timetable : defaults.timetable,
        habits: Array.isArray(parsed.habits) ? parsed.habits : defaults.habits,
        leetcode: Array.isArray(parsed.leetcode) ? parsed.leetcode : defaults.leetcode,
        notes: Array.isArray(parsed.notes) ? parsed.notes : defaults.notes,
        profile: parsed.profile ? { ...defaults.profile, ...parsed.profile } : defaults.profile,
        settings: parsed.settings ? { ...defaults.settings, ...parsed.settings } : defaults.settings,
      });
      return { ok: true };
    } catch {
      return { ok: false, error: "Could not parse JSON file." };
    }
  }, []);

  const resetDemoData = useCallback(() => {
    setState(createDefaultState());
  }, []);

  const value: AppStateCtx = {
    logicalToday,
    tasks: state.tasks,
    addTask,
    updateTask,
    toggleTaskComplete,
    deleteTask,
    toggleSubtask,
    routines: state.routines,
    addRoutine,
    updateRoutine,
    deleteRoutine,
    incrementRoutine,
    toggleRoutineComplete,
    courses: state.courses,
    courseOfDay,
    addCourse,
    updateCourse,
    deleteCourse,
    pinCourseForToday,
    toggleCourseDoneToday,
    timetable: state.timetable,
    subjectOfDay,
    setTimetableMode,
    addSubject,
    updateSubject,
    deleteSubject,
    moveSubject,
    toggleSubjectDoneToday,
    advanceSequenceNow,
    habits: state.habits,
    toggleHabitToday,
    leetcode: state.leetcode,
    addLeetcode,
    notes: state.notes,
    addNote,
    deleteNote,
    profile: state.profile,
    addXp,
    settings: state.settings,
    updateSettings,
    exportSnapshot,
    importSnapshot,
    resetDemoData,
    undoToast,
    dismissUndo,
    triggerUndo,
    quoteOfDay,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAppState must be used within AppStateProvider");
  return ctx;
}
