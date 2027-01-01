# LifeOS — Daily Companion & Desktop Sticky Note

A lightweight, **aurora-glass** student productivity dashboard paired with a **~1 MB native Windows desktop sticky note** that sits right on your wallpaper (behind your open apps, zero title bar, auto-shrinking height) and stays live-synced with the full Dashboard — **100% offline, zero Electron, zero heavy installs**.

- **Live Web App:** https://desktop-to-do-tracker.vercel.app
- **GitHub Repo:** https://github.com/25it104-sreevarsha/Desktop-To-Do-Tracker

---

## Features

- **Native Windows Desktop Sticky Note (`desktop-widget/LifeOS-Widget.ps1`)**
  - Borderless, rounded, shiny **obsidian + neon purple → cyan → pink aurora** pills floating over a wallpaper-merged glass card.
  - **Desktop-only layer (`HWND_BOTTOM` + `WS_EX_TOOLWINDOW`)** — never floats over Chrome, VS Code, or other apps, and stays hidden from Alt+Tab and the taskbar.
  - **Auto-shrinking height** — only displays what is remaining today. Tick an item off and the box physically shrinks down to an `All done for today ✨` pill.
  - **Grouped daily routines** — starts clean with:
    - `LeetCode Problem` (one card with **4 clickable checkboxes** — disappears once all 4 are checked; also auto-ticks when logging a problem on the Dashboard's LeetCode page)
    - `Japanese — 1 hour` (60-minute timed session linked to the Focus Timer)
    - `Today's Course`
  - **Right-click menu** (keeps the note surface clean):
    - `Open Dashboard`
    - `Background` (`Light Glass`, `Clear (Wallpaper)`, `Dark Glass`)
    - `Transparency` (`100%`, `88%`, `75%`, `60%`)
    - `Lock / Unlock Position`
    - `Reset Position`
    - `Close Sticky Note`
- **Full Dashboard (`src/`)**
  - Daily Routines, Course / Video of the Day (+ Watchlist Queue), and Subject Timetable (`In Order` rotation or `By Weekday`)
  - Tasks (list + Kanban, subtasks, pin/favorite, categories, priorities)
  - Calendar, Habits (30-day heatmap), LeetCode Tracker, Pomodoro Focus Timer, Analytics (Recharts), Notes, Gamified Profile, Dark/Light/Auto Theme
  - Configurable **Night-Owl Day Reset Hour** (defaults to `4:00 AM`) and 5-second **Undo Toast**
  - **Two-way live sync** between the Desktop Sticky Note and the local Dashboard via `lifeos-data.json`

---

## Set Up on a New Laptop (3 Easy Steps)

> Requires **Windows 10/11** and **Node.js** (only needed once during install to build `dist/`).

1. **Download this repo**
   - Click **Code → Download ZIP** and extract it *(or run:)*
     ```powershell
     git clone https://github.com/25it104-sreevarsha/Desktop-To-Do-Tracker.git
     ```
2. **Double-click `Install LifeOS.bat`**
   - Automatically builds the Dashboard (first time only), installs the tiny **~1 MB standalone app** into `%LocalAppData%\LifeOS\`, and sets up:
     - **Auto-start on Windows boot** (`shell:startup\LifeOS Sticky Note.lnk`)
     - **Desktop shortcuts:** `LifeOS Sticky Note` and `LifeOS Dashboard` (with the custom aurora icon)
     - **Clean Uninstall entry** in `Windows Settings → Apps → LifeOS Sticky Note`
   - Launches your Sticky Note right away.
3. **Delete the downloaded repo folder anytime** — the installed app keeps working completely independently!

> **Tip:** Press **`Win + D`** (Show Desktop) anytime to see your Sticky Note sitting quietly on your wallpaper. Drag it to an open corner, then **right-click → Lock Position**.

---

## Backing Up & Moving Your Data to a New Laptop

Your personal tasks, routines, courses, and timetable are intentionally **git-ignored** (`lifeos-data.json` and `widget-pos.json`), so they are never exposed on GitHub.

To transfer your progress to another laptop, use either method:
- **Option A (Easiest):** Open **Dashboard → Settings → Export JSON**, copy the file to your new laptop, then **Settings → Import JSON**.
- **Option B (Direct file copy):** Copy `%LocalAppData%\LifeOS\lifeos-data.json` from the old laptop into `%LocalAppData%\LifeOS\lifeos-data.json` on the new laptop.

---

## How to Uninstall

Open **Windows Settings → Apps → Installed apps → LifeOS Sticky Note → Uninstall**.  
It cleanly stops the running sticky note/server, removes the Startup & Desktop shortcuts, deletes the registry entry, and removes `%LocalAppData%\LifeOS\`.

---

## Development & Web Deployment

```powershell
npm install
npm run dev      # Local dev server (http://localhost:5173)
npm run build    # Production static build -> dist/
npm run lint     # Run oxlint
```

- **Local dev launchers:** `Launch LifeOS Widget.bat` and `Launch LifeOS Dashboard.bat` run directly from the repo during development.
- **Web deployment (Vercel):** Connected to `main` — every `git push` automatically deploys to https://desktop-to-do-tracker.vercel.app. *(Note: the hosted web version uses each browser's `localStorage`; the borderless wallpaper sticky note is provided by the Windows standalone install above.)*

---

## Project Structure

```text
desktop-widget/
  LifeOS-Widget.ps1           # Native WPF borderless desktop-layer sticky note
  LifeOS-Server.ps1           # Built-in HttpListener (~0.9 MB Dashboard + /api/state sync)
  Open-Dashboard.ps1          # Launches local server on demand + opens app window
  Install-LifeOS.ps1          # One-click standalone installer (~1 MB -> %LocalAppData%\LifeOS)
  Uninstall-LifeOS.ps1        # Clean uninstaller (registered in Windows Settings -> Apps)
  Launch-Widget-Silent.vbs    # Zero-console launcher for the Sticky Note
  Launch-Dashboard-Silent.vbs # Zero-console launcher for the Dashboard
  lifeos.ico                  # Multi-size custom Windows app icon
public/
  favicon.svg                 # Custom neon aurora web/PWA icon
  manifest.webmanifest        # PWA manifest
src/
  components/                 # AppShell, Sidebar, Topbar, QuickAddModal, UI kit, UndoToast
  context/                    # AppStateContext (persistence + live sync), ThemeContext
  pages/                      # Dashboard, Routines, DesktopWidget, Tasks, CalendarView,
                              # Habits, Leetcode, Pomodoro, Analytics, Notes, Settings, Profile
  types/                      # Shared domain types
  utils/                      # constants, helpers, clean-slate seed data
Install LifeOS.bat            # Double-click installer entry point
Launch LifeOS Widget.bat      # Dev-mode widget launcher
Launch LifeOS Dashboard.bat   # Dev-mode dashboard launcher
```
