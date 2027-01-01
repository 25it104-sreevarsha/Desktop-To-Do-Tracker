import type { Category, CoursePlatform, Priority } from "../types";

export const CATEGORIES: Category[] = [
  "Personal",
  "College",
  "Leetcode",
  "Japanese",
  "Course",
  "Hackerrank",
  "NPTEL",
  "Internship",
  "Hackathon",
  "Certification",
  "Placement",
  "Health",
  "Finance",
  "Family",
  "Projects",
];

export const PRIORITIES: Priority[] = ["Low", "Medium", "High", "Critical"];

export const COURSE_PLATFORMS: CoursePlatform[] = [
  "YouTube",
  "WhatsApp",
  "Course",
  "NPTEL",
  "Article",
];

export const ACCENT_COLORS = {
  cyan: "var(--color-cyan)",
  violet: "var(--color-violet)",
  pink: "var(--color-pink)",
  amber: "var(--color-amber)",
} as const;

export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export const STORAGE_KEY = "lifeos_state_v3";
export const THEME_KEY = "lifeos_theme_pref_v1";
export const SYNC_CHANNEL = "lifeos-sync-v3";
