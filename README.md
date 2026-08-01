# LifeOS — Student Productivity Dashboard (Frontend Demo)

A working, polished frontend prototype for LifeOS: dashboard, task management,
calendar, habits, LeetCode tracker, focus timer, analytics, notes, and a
gamified profile. Built with **React 19 + Vite + TypeScript + Tailwind v4 +
Framer Motion + Recharts**.

Design direction: "aurora glass" — dark navy base, glassmorphic cards, and a
signature violet→cyan→pink gradient ring used consistently for XP, streaks,
habit %, and the focus timer. Space Grotesk for display type, Inter for body,
JetBrains Mono for data/stats (problem counts, timestamps, streak numbers) —
a nod to the coder/hacker context of the app.

All data is **in-memory only** (seeded with realistic sample data) — nothing
persists on refresh yet. That's intentional for this phase: it's a fast,
honest way to see and click through the real UI before wiring up a backend.

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL. `npm run build` produces a static `dist/`
you can deploy directly to Vercel/Netlify.

## What's built (Phase 1)

- Dashboard: greeting, live clock, quote, today's focus, habit snapshot,
  upcoming deadlines, weekly summary, animated XP/streak rings
- Tasks: create/edit/delete, priority, 13 categories, subtasks with
  progress rollup, pin/favorite, list view + Kanban view, quick-add modal
- Calendar: month grid with tasks plotted per day, day detail panel
- Habits: daily toggle, 30-day heatmap strip, live streak calculation
- LeetCode tracker: difficulty split (pie), topic breakdown, revision flags,
  problem log, quick "log a problem" flow that awards XP
- Focus timer: Pomodoro (25/5/15) with animated ring countdown, auto-cycles
  focus → break, awards XP per completed session
- Analytics: weekly completion trend, habit consistency, tasks by category
  and by priority (Recharts)
- Notes: markdown-ready note cards, tagging
- Settings: dark/light/auto theme, JSON export of current session data
- Profile: level/XP ring, streak, achievements grid
- Dark/light/auto theme, keyboard-focus states, `prefers-reduced-motion`
  respected throughout

## What's intentionally deferred (Phase 2+)

This brief also asked for a real backend, auth, and a much longer list of
trackers (Hackerrank, courses, projects, hackathons, internships, goals,
AI assistant, PDF/CSV report export, notes with images/attachments, file
storage, PWA/offline). Building all of that as *actually working, persisted*
software is a multi-week engineering effort, not something to fake — so it's
left out rather than stubbed with buttons that silently do nothing.

Suggested build order for phase 2, each shippable independently:

1. **Auth + persistence backend** — Node/Express + MongoDB (Mongoose) with
   the collections below; JWT auth; wire the existing frontend contexts to
   real API calls (the `AppStateContext` interface is already shaped like a
   data layer, so this is a swap, not a rewrite).
2. **Remaining trackers** — Hackerrank, Courses, Projects, Hackathons,
   Internships, Goals — each is structurally identical to the LeetCode
   tracker already built (list + stats + log form), so they're fast to
   replicate once the backend pattern above exists.
3. **AI assistant** — a chat panel calling an LLM with the user's real task/
   habit data as context ("what should I work on today?", generate a
   revision plan, summarize the week).
4. **Report generator + export** — PDF/CSV export of the Analytics views.
5. **PWA + offline sync**, **file attachments on tasks/notes**.

### Suggested MongoDB schema (for phase 2)

```
users        { _id, name, email, passwordHash, avatarSeed, level, xp, streak, achievements[] }
tasks        { _id, userId, title, description, priority, category, status,
               dueDate, progress, pinned, favorite, subtasks[], estimatedMinutes, createdAt }
habits       { _id, userId, name, emoji, color, goalPerWeek, history[] }
leetcode     { _id, userId, title, difficulty, topic, link, solvedAt, needsRevision, favorite }
hackerrank   { _id, userId, domain, problemsSolved, stars, badges[], goal }
courses      { _id, userId, platform, name, progress, modules, quiz, examDate, certStatus }
projects     { _id, userId, name, status, githubLink, liveLink, progress, deadline, tech[] }
hackathons   { _id, userId, name, status, deadline, checklist[] }
internships  { _id, userId, company, status, offerLetter, joiningDate }
goals        { _id, userId, type, title, progress, targetDate }
notes        { _id, userId, title, content, tag, updatedAt, attachments[] }
```

## Project structure

```
src/
  components/
    layout/   AppShell, Sidebar, Topbar, QuickAddModal
    ui/       GlassCard, ProgressRing, Chip, Button, Modal
  context/    ThemeContext, AppStateContext (swap for real API calls later)
  pages/      Dashboard, Tasks, CalendarView, Habits, Leetcode, Pomodoro,
              Analytics, Notes, Settings, Profile
  types/      shared domain types
  utils/      mockData (seed data), helpers
```
