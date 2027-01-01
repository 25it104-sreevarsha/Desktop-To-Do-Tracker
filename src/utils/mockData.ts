import type {
  AppSettings,
  CourseItem,
  Habit,
  LeetcodeProblem,
  Note,
  Profile,
  Routine,
  Task,
  TimetableState,
} from "../types";

let idCounter = 0;
export const nextId = () => `id_${Date.now()}_${idCounter++}`;

export const seedRoutines: Routine[] = [
  {
    id: "rt_leetcode_1",
    title: "LeetCode Problem 1",
    emoji: "🧩",
    color: "violet",
    kind: "check",
    targetCount: 1,
    mandatory: true,
    progressByDay: {},
  },
  {
    id: "rt_leetcode_2",
    title: "LeetCode Problem 2",
    emoji: "🧩",
    color: "violet",
    kind: "check",
    targetCount: 1,
    mandatory: true,
    progressByDay: {},
  },
  {
    id: "rt_leetcode_3",
    title: "LeetCode Problem 3",
    emoji: "🧩",
    color: "violet",
    kind: "check",
    targetCount: 1,
    mandatory: true,
    progressByDay: {},
  },
  {
    id: "rt_leetcode_4",
    title: "LeetCode Problem 4",
    emoji: "🧩",
    color: "violet",
    kind: "check",
    targetCount: 1,
    mandatory: true,
    progressByDay: {},
  },
  {
    id: "rt_japanese_1h",
    title: "Japanese — 1 hour",
    emoji: "🇯🇵",
    color: "pink",
    kind: "timed",
    targetCount: 1,
    durationMinutes: 60,
    mandatory: true,
    progressByDay: {},
  },
  {
    id: "rt_todays_course",
    title: "Today's Course",
    emoji: "📺",
    color: "cyan",
    kind: "check",
    targetCount: 1,
    mandatory: true,
    progressByDay: {},
  },
];

export const seedCourses: CourseItem[] = [];

export const seedTimetable: TimetableState = {
  mode: "sequence",
  sequenceIndex: 0,
  subjects: [],
};

export const seedTasks: Task[] = [];

export const seedHabits: Habit[] = [];

export const seedLeetcode: LeetcodeProblem[] = [];

export const seedNotes: Note[] = [];

export const seedProfile: Profile = {
  name: "Siya",
  handle: "@siya.builds",
  avatarSeed: "siya",
  level: 1,
  xp: 0,
  xpToNext: 200,
  streak: 0,
  longestStreak: 0,
  achievements: [],
};

export const seedSettings: AppSettings = {
  dayStartHour: 4,
  taskReminders: true,
  habitStreakAlerts: true,
  dailyDigest: true,
  widgetOpacity: 0.88,
  widgetCompact: false,
  widgetShowCompleted: false,
};

export const quotes = [
  "Small consistent reps beat heroic all-nighters.",
  "Your streak is a promise to future-you. Keep it.",
  "One task ticked at a time builds an unstoppable day.",
  "Focus on what's in front of you right now.",
  "Consistency turns ordinary days into extraordinary progress.",
  "Protect your focus like it's your favorite hour of the day.",
];
