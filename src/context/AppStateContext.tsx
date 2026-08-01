import { formatISO } from "date-fns";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Habit, LeetcodeProblem, Note, Profile, Task } from "../types";
import {
  nextId,
  quotes,
  seedHabits,
  seedLeetcode,
  seedNotes,
  seedProfile,
  seedTasks,
} from "../utils/mockData";

interface AppStateCtx {
  tasks: Task[];
  addTask: (t: Omit<Task, "id" | "createdAt">) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;

  habits: Habit[];
  toggleHabitToday: (id: string) => void;

  leetcode: LeetcodeProblem[];
  addLeetcode: (p: Omit<LeetcodeProblem, "id">) => void;

  notes: Note[];
  addNote: (n: Omit<Note, "id" | "updatedAt">) => void;
  deleteNote: (id: string) => void;

  profile: Profile;
  addXp: (amount: number) => void;

  quoteOfDay: string;
}

const Ctx = createContext<AppStateCtx | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [tasks, setTasks] = useState<Task[]>(seedTasks);
  const [habits, setHabits] = useState<Habit[]>(seedHabits);
  const [leetcode, setLeetcode] = useState<LeetcodeProblem[]>(seedLeetcode);
  const [notes, setNotes] = useState<Note[]>(seedNotes);
  const [profile, setProfile] = useState<Profile>(seedProfile);

  const quoteOfDay = useMemo(() => quotes[new Date().getDate() % quotes.length], []);

  function addXp(amount: number) {
    setProfile((p) => {
      let xp = p.xp + amount;
      let level = p.level;
      let xpToNext = p.xpToNext;
      while (xp >= xpToNext) {
        xp -= xpToNext;
        level += 1;
        xpToNext = Math.round(xpToNext * 1.15);
      }
      return { ...p, xp, level, xpToNext };
    });
  }

  function addTask(t: Omit<Task, "id" | "createdAt">) {
    setTasks((prev) => [
      { ...t, id: nextId(), createdAt: formatISO(new Date(), { representation: "date" }) },
      ...prev,
    ]);
  }

  function updateTask(id: string, patch: Partial<Task>) {
    setTasks((prev) => {
      const wasCompleted = prev.find((t) => t.id === id)?.status === "Completed";
      const next = prev.map((t) => (t.id === id ? { ...t, ...patch } : t));
      if (patch.status === "Completed" && !wasCompleted) addXp(25);
      return next;
    });
  }

  function deleteTask(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  function toggleSubtask(taskId: string, subtaskId: string) {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const subtasks = t.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s));
        const progress = subtasks.length
          ? Math.round((subtasks.filter((s) => s.done).length / subtasks.length) * 100)
          : t.progress;
        return { ...t, subtasks, progress };
      })
    );
  }

  function toggleHabitToday(id: string) {
    const today = formatISO(new Date(), { representation: "date" });
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== id) return h;
        const has = h.history.includes(today);
        const history = has ? h.history.filter((d) => d !== today) : [today, ...h.history];
        if (!has) addXp(10);
        return { ...h, history };
      })
    );
  }

  function addLeetcode(p: Omit<LeetcodeProblem, "id">) {
    setLeetcode((prev) => [{ ...p, id: nextId() }, ...prev]);
    addXp(p.difficulty === "Hard" ? 30 : p.difficulty === "Medium" ? 20 : 10);
  }

  function addNote(n: Omit<Note, "id" | "updatedAt">) {
    setNotes((prev) => [
      { ...n, id: nextId(), updatedAt: formatISO(new Date(), { representation: "date" }) },
      ...prev,
    ]);
  }

  function deleteNote(id: string) {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }

  const value: AppStateCtx = {
    tasks,
    addTask,
    updateTask,
    deleteTask,
    toggleSubtask,
    habits,
    toggleHabitToday,
    leetcode,
    addLeetcode,
    notes,
    addNote,
    deleteNote,
    profile,
    addXp,
    quoteOfDay,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAppState must be used within AppStateProvider");
  return ctx;
}
