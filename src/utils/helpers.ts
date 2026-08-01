import { isToday, parseISO } from "date-fns";
import type { Priority, Task, TaskStatus } from "../types";

export function greeting(hour: number): string {
  if (hour < 5) return "Still up, night owl";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 21) return "Good evening";
  return "Good night";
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

export function tasksDueToday(tasks: Task[]): Task[] {
  return tasks.filter((t) => isToday(parseISO(t.dueDate)) && t.status !== "Completed" && t.status !== "Cancelled");
}

export function completionRate(tasks: Task[]): number {
  if (tasks.length === 0) return 0;
  const done = tasks.filter((t) => t.status === "Completed").length;
  return Math.round((done / tasks.length) * 100);
}

export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function formatMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}
