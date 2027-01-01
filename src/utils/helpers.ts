import { format, isSameDay, parseISO, subDays } from "date-fns";
import type { Priority, Routine, SubjectEntry, Task, TaskStatus, TimetableState } from "../types";

export function greeting(hour: number): string {
  if (hour < 5) return "Still up, night owl";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 21) return "Good evening";
  return "Good night";
}

/**
 * Returns the logical "today" string (YYYY-MM-DD), honoring the user's
 * night-owl dayStartHour (e.g. at 1:30 AM with dayStartHour=4, it's still yesterday).
 */
export function getLogicalToday(dayStartHour = 4, now = new Date()): string {
  const shifted = new Date(now);
  if (now.getHours() < dayStartHour) {
    shifted.setDate(shifted.getDate() - 1);
  }
  return format(shifted, "yyyy-MM-dd");
}

/** Safe local parsing for YYYY-MM-DD strings (avoids UTC timezone shift). */
export function parseLocalDate(isoDate: string): Date {
  if (!isoDate) return new Date();
  return parseISO(isoDate);
}

export function formatShortDate(isoDate: string): string {
  try {
    return format(parseLocalDate(isoDate), "MMM d");
  } catch {
    return isoDate;
  }
}

export function isDueOnLogicalToday(dueDate: string, logicalToday: string): boolean {
  try {
    return isSameDay(parseLocalDate(dueDate), parseLocalDate(logicalToday));
  } catch {
    return dueDate === logicalToday;
  }
}

export const priorityWeight: Record<Priority, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export const priorityColor: Record<Priority, string> = {
  Critical: "#ff6fa5",
  High: "#ffb454",
  Medium: "#4cd3c2",
  Low: "#7c6cff",
};

export const statusColor: Record<TaskStatus, string> = {
  Pending: "#6b7280",
  "In Progress": "#4cd3c2",
  Completed: "#22c55e",
  Cancelled: "#ef4444",
  "On Hold": "#ffb454",
};

export function tasksDueToday(tasks: Task[], logicalToday = format(new Date(), "yyyy-MM-dd")): Task[] {
  return tasks.filter(
    (t) =>
      isDueOnLogicalToday(t.dueDate, logicalToday) &&
      t.status !== "Completed" &&
      t.status !== "Cancelled"
  );
}

export function completionRate(tasks: Task[]): number {
  if (tasks.length === 0) return 0;
  const done = tasks.filter((t) => t.status === "Completed").length;
  return Math.round((done / tasks.length) * 100);
}

export function getRoutineProgress(routine: Routine, dayKey: string): number {
  return Math.max(0, routine.progressByDay[dayKey] ?? 0);
}

export function isRoutineDone(routine: Routine, dayKey: string): boolean {
  return getRoutineProgress(routine, dayKey) >= routine.targetCount;
}

export function getRoutineStreak(routine: Routine, dayKey: string): number {
  let streak = 0;
  let d = parseLocalDate(dayKey);
  // If today isn't done yet, check starting from yesterday so active streaks stay visible.
  if (!isRoutineDone(routine, format(d, "yyyy-MM-dd"))) {
    d = subDays(d, 1);
  }
  while (isRoutineDone(routine, format(d, "yyyy-MM-dd"))) {
    streak++;
    d = subDays(d, 1);
  }
  return streak;
}

export function getSubjectOfDay(timetable: TimetableState, dayKey: string): SubjectEntry | null {
  if (timetable.subjects.length === 0) return null;
  if (timetable.mode === "weekday") {
    const weekday = parseLocalDate(dayKey).getDay();
    return timetable.subjects.find((s) => s.weekdays.includes(weekday)) ?? null;
  }
  const idx = ((timetable.sequenceIndex % timetable.subjects.length) + timetable.subjects.length) % timetable.subjects.length;
  return timetable.subjects[idx] ?? null;
}

export function isSubjectDoneToday(subject: SubjectEntry | null, dayKey: string): boolean {
  if (!subject) return false;
  return subject.completedDays.includes(dayKey);
}

/** Gentle visual urgency accent based on time of day and remaining mandatory items. */
export function urgencyTone(hour: number, remainingMandatory: number): "calm" | "warm" | "urgent" | "done" {
  if (remainingMandatory === 0) return "done";
  if (hour >= 21) return "urgent";
  if (hour >= 17) return "warm";
  return "calm";
}

export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function formatMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function safeExternalUrl(url?: string): string | null {
  if (!url || !url.trim()) return null;
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^www\./i.test(trimmed)) return `https://${trimmed}`;
  return null;
}

export async function openMiniWidgetPopup() {
  // Prefer the native borderless Windows Desktop Sticky Note when running locally
  try {
    const res = await fetch("/api/open-widget", { method: "POST" });
    if (res.ok) return;
  } catch {
    // Fallback to browser popup on static deployments (e.g. Vercel)
  }

  const url = `${window.location.origin}${window.location.pathname}#/widget`;
  const width = 300;
  const height = 380;
  const left = Math.max(0, window.screen.availWidth - width - 24);
  const top = Math.max(0, 48);
  window.open(
    url,
    "LifeOSMiniWidget",
    `popup=yes,width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,location=no,status=no`
  );
}
