import { addDays, formatISO, subDays } from "date-fns";
import type { Habit, LeetcodeProblem, Note, Profile, Task } from "../types";

const iso = (d: Date) => formatISO(d, { representation: "date" });
const today = new Date();

let idCounter = 0;
export const nextId = () => `id_${Date.now()}_${idCounter++}`;

export const seedTasks: Task[] = [
  {
    id: nextId(),
    title: "Finish PEC 3.0 slides 10–13",
    description: "AI Medicine Availability Finder — wrap the remaining deck slides (impact, roadmap, ask).",
    priority: "Critical",
    category: "Hackathon",
    status: "In Progress",
    dueDate: iso(addDays(today, 1)),
    progress: 70,
    pinned: true,
    favorite: true,
    subtasks: [
      { id: nextId(), title: "Slide 10 — architecture", done: true },
      { id: nextId(), title: "Slide 11 — dataset & sourcing", done: true },
      { id: nextId(), title: "Slide 12 — impact metrics", done: false },
      { id: nextId(), title: "Slide 13 — roadmap & ask", done: false },
    ],
    estimatedMinutes: 90,
    createdAt: iso(subDays(today, 2)),
  },
  {
    id: nextId(),
    title: "CardioGuard-Mesh: polish supervisor dashboard demo flow",
    description: "Rehearse the live click-through of the wearable alert states before judging.",
    priority: "High",
    category: "Hackathon",
    status: "Pending",
    dueDate: iso(addDays(today, 2)),
    progress: 40,
    pinned: true,
    favorite: false,
    subtasks: [
      { id: nextId(), title: "Check alert threshold demo", done: true },
      { id: nextId(), title: "Rehearse Q&A on LoRa mesh healing", done: false },
    ],
    estimatedMinutes: 60,
    createdAt: iso(subDays(today, 5)),
  },
  {
    id: nextId(),
    title: "JLPT N5 — Chapter 8 vocabulary review",
    priority: "Medium",
    category: "Certification",
    status: "Pending",
    dueDate: iso(today),
    progress: 20,
    pinned: false,
    favorite: false,
    subtasks: [],
    estimatedMinutes: 30,
    createdAt: iso(subDays(today, 1)),
  },
  {
    id: nextId(),
    title: "Solve 2 DP problems (daily goal)",
    priority: "Medium",
    category: "Leetcode",
    status: "Pending",
    dueDate: iso(today),
    progress: 0,
    pinned: false,
    favorite: false,
    subtasks: [],
    estimatedMinutes: 45,
    createdAt: iso(today),
  },
  {
    id: nextId(),
    title: "NPTEL — Week 6 assignment: ML Foundations",
    priority: "High",
    category: "NPTEL",
    status: "In Progress",
    dueDate: iso(addDays(today, 3)),
    progress: 55,
    pinned: false,
    favorite: false,
    subtasks: [],
    estimatedMinutes: 50,
    createdAt: iso(subDays(today, 3)),
  },
  {
    id: nextId(),
    title: "Reply to WSA internship coordinator",
    priority: "Low",
    category: "Internship",
    status: "Pending",
    dueDate: iso(addDays(today, 4)),
    progress: 0,
    pinned: false,
    favorite: false,
    subtasks: [],
    createdAt: iso(subDays(today, 1)),
  },
  {
    id: nextId(),
    title: "ArthaRaksha AI — retrain RandomForest on updated synthetic set",
    priority: "Medium",
    category: "Projects",
    status: "Completed",
    dueDate: iso(subDays(today, 2)),
    progress: 100,
    pinned: false,
    favorite: false,
    subtasks: [],
    createdAt: iso(subDays(today, 10)),
  },
  {
    id: nextId(),
    title: "Gym — leg day",
    priority: "Low",
    category: "Health",
    status: "Pending",
    dueDate: iso(today),
    progress: 0,
    pinned: false,
    favorite: false,
    subtasks: [],
    createdAt: iso(today),
  },
];

export const seedHabits: Habit[] = [
  { id: nextId(), name: "Drink Water", emoji: "💧", color: "cyan", goalPerWeek: 7, history: buildStreak(6) },
  { id: nextId(), name: "LeetCode Daily", emoji: "🧩", color: "violet", goalPerWeek: 5, history: buildStreak(4) },
  { id: nextId(), name: "JLPT Vocab", emoji: "🇯🇵", color: "pink", goalPerWeek: 6, history: buildStreak(3) },
  { id: nextId(), name: "Exercise", emoji: "🏋️", color: "amber", goalPerWeek: 4, history: buildStreak(2) },
  { id: nextId(), name: "Journal", emoji: "📓", color: "cyan", goalPerWeek: 5, history: buildStreak(5) },
];

function buildStreak(days: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < 30; i++) {
    if (i < days || Math.random() > 0.45) out.push(iso(subDays(today, i)));
  }
  return out;
}

export const seedLeetcode: LeetcodeProblem[] = [
  { id: nextId(), title: "Two Sum", difficulty: "Easy", topic: "HashMap", link: "#", solvedAt: iso(subDays(today, 1)), needsRevision: false, favorite: false },
  { id: nextId(), title: "Longest Palindromic Substring", difficulty: "Medium", topic: "DP", link: "#", solvedAt: iso(subDays(today, 1)), needsRevision: true, favorite: true },
  { id: nextId(), title: "Course Schedule", difficulty: "Medium", topic: "Graphs", link: "#", solvedAt: iso(subDays(today, 2)), needsRevision: false, favorite: false },
  { id: nextId(), title: "Merge Intervals", difficulty: "Medium", topic: "Sorting", link: "#", solvedAt: iso(subDays(today, 3)), needsRevision: true, favorite: false },
  { id: nextId(), title: "Trapping Rain Water", difficulty: "Hard", topic: "Stack", link: "#", solvedAt: iso(subDays(today, 4)), needsRevision: false, favorite: true },
  { id: nextId(), title: "Word Break", difficulty: "Medium", topic: "DP", link: "#", solvedAt: iso(subDays(today, 5)), needsRevision: false, favorite: false },
  { id: nextId(), title: "Binary Tree Zigzag", difficulty: "Medium", topic: "Trees", link: "#", solvedAt: iso(subDays(today, 6)), needsRevision: false, favorite: false },
];

export const seedNotes: Note[] = [
  {
    id: nextId(),
    title: "PEC 3.0 — judge Q&A prep",
    content: "Anticipated questions on data sourcing for medicine availability + fallback for offline pharmacies.",
    tag: "hackathon",
    updatedAt: iso(subDays(today, 1)),
  },
  {
    id: nextId(),
    title: "CardioGuard-Mesh — mesh healing talking points",
    content: "Explain self-healing LoRa mesh in one sentence: nodes reroute automatically when a link drops.",
    tag: "hackathon",
    updatedAt: iso(subDays(today, 3)),
  },
  {
    id: nextId(),
    title: "N5 grammar cheatsheet",
    content: "〜てもいい, 〜てはいけない, 〜たことがある — review before next mock test.",
    tag: "japanese",
    updatedAt: iso(subDays(today, 5)),
  },
];

export const seedProfile: Profile = {
  name: "Siya",
  handle: "@siya.builds",
  avatarSeed: "siya",
  level: 14,
  xp: 3260,
  xpToNext: 4000,
  streak: 12,
  longestStreak: 27,
  achievements: ["7-Day Streak", "50 Tasks Shipped", "Hackathon Finisher", "DP Novice"],
};

export const quotes = [
  "Ship the ugly version today; polish the shipped version tomorrow.",
  "A prototype that runs beats a plan that's perfect.",
  "Small consistent reps beat heroic all-nighters.",
  "Your streak is a promise to future-you. Keep it.",
  "Done is a feature. Perfect is a trap.",
];
