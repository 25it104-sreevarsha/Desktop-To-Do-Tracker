import { HashRouter, Route, Routes } from "react-router-dom";
import AppShell from "./components/layout/AppShell";
import { AppStateProvider } from "./context/AppStateContext";
import { ThemeProvider } from "./context/ThemeContext";
import Analytics from "./pages/Analytics";
import CalendarView from "./pages/CalendarView";
import Dashboard from "./pages/Dashboard";
import Habits from "./pages/Habits";
import Leetcode from "./pages/Leetcode";
import Notes from "./pages/Notes";
import Pomodoro from "./pages/Pomodoro";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import Tasks from "./pages/Tasks";

export default function App() {
  return (
    <ThemeProvider>
      <AppStateProvider>
        <HashRouter>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/tasks" element={<Tasks />} />
              <Route path="/calendar" element={<CalendarView />} />
              <Route path="/habits" element={<Habits />} />
              <Route path="/leetcode" element={<Leetcode />} />
              <Route path="/pomodoro" element={<Pomodoro />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/notes" element={<Notes />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/profile" element={<Profile />} />
            </Route>
          </Routes>
        </HashRouter>
      </AppStateProvider>
    </ThemeProvider>
  );
}
