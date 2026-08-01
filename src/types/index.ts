export type Priority = "Low" | "Medium" | "High" | "Critical";

export type TaskStatus = "Pending" | "In Progress" | "Completed" | "Cancelled" | "On Hold";

export type Category =
  | "Personal"
  | "College"
  | "Leetcode"
  | "Hackerrank"
  | "NPTEL"
  | "Internship"
  | "Hackathon"
  | "Certification"
  | "Placement"
  | "Health"
  | "Finance"
  | "Family"
  | "Projects";

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: Priority;
  category: Category;
  status: TaskStatus;
  dueDate: string; // ISO date
  progress: number; // 0-100
  pinned: boolean;
  favorite: boolean;
  subtasks: Subtask[];
  estimatedMinutes?: number;
  createdAt: string;
}

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  color: string;
  history: string[]; // ISO dates habit was completed
  goalPerWeek: number;
}

export interface LeetcodeProblem {
  id: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  topic: string;
  link: string;
  solvedAt: string;
  needsRevision: boolean;
  favorite: boolean;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  tag: string;
  updatedAt: string;
}

export interface Profile {
  name: string;
  handle: string;
  avatarSeed: string;
  level: number;
  xp: number;
  xpToNext: number;
  streak: number;
  longestStreak: number;
  achievements: string[];
}

export type ThemeMode = "dark" | "light";
