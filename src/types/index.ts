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
  | "Projects"
  | "Japanese"
  | "Course";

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
  dueDate: string; // ISO date YYYY-MM-DD
  progress: number; // 0-100
  pinned: boolean;
  favorite: boolean;
  subtasks: Subtask[];
  estimatedMinutes?: number;
  createdAt: string;
}

export type RoutineKind = "check" | "counter" | "timed";

export interface Routine {
  id: string;
  title: string;
  emoji: string;
  color: "cyan" | "violet" | "pink" | "amber";
  kind: RoutineKind;
  targetCount: number; // used for "counter" (e.g. 4 LeetCode problems); 1 for check/timed
  unitLabel?: string; // e.g. "problems"
  durationMinutes?: number; // used for "timed" (e.g. 30 min Japanese course)
  mandatory: boolean; // always shown in the desktop reminder widget until done
  // Daily progress keyed by logical day YYYY-MM-DD
  progressByDay: Record<string, number>;
  // Links to built-in trackers for automatic increments (e.g. "leetcode")
  autoLink?: "leetcode";
}

export type CoursePlatform = "YouTube" | "WhatsApp" | "Course" | "NPTEL" | "Article";

export interface CourseItem {
  id: string;
  title: string;
  platform: CoursePlatform;
  url?: string;
  notes?: string;
  completedDay?: string; // logical day completed
  assignedDay?: string; // logical day pinned as Course of the Day
}

export type TimetableMode = "weekday" | "sequence";

export interface SubjectEntry {
  id: string;
  name: string;
  emoji: string;
  color: "cyan" | "violet" | "pink" | "amber";
  topics?: string;
  weekdays: number[]; // 0 = Sun ... 6 = Sat (used in "weekday" mode)
  completedDays: string[]; // logical days ticked complete
}

export interface TimetableState {
  mode: TimetableMode;
  subjects: SubjectEntry[];
  sequenceIndex: number; // current subject index for "sequence" mode
  lastAdvancedDay?: string; // prevents advancing twice on the same logical day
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

export interface AppSettings {
  dayStartHour: number; // 0-6, e.g. 4 means 1 AM still counts as "yesterday"
  taskReminders: boolean;
  habitStreakAlerts: boolean;
  dailyDigest: boolean;
  widgetOpacity: number; // 0.45 - 1
  widgetCompact: boolean;
  widgetShowCompleted: boolean;
}

export interface UndoEntry {
  id: string;
  label: string;
  undo: () => void;
}

export type ThemeMode = "dark" | "light";
