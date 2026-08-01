import { Download, Moon, Sun, SunMoon, Upload } from "lucide-react";
import GlassCard from "../components/ui/GlassCard";
import Button from "../components/ui/Button";
import { useTheme } from "../context/ThemeContext";
import { useAppState } from "../context/AppStateContext";

export default function Settings() {
  const { pref, setPref } = useTheme();
  const { tasks, habits, notes, leetcode } = useAppState();

  function exportData() {
    const blob = new Blob([JSON.stringify({ tasks, habits, notes, leetcode }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "lifeos-export.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <h1 className="font-display text-2xl font-semibold">Settings</h1>

      <GlassCard>
        <h2 className="font-display font-semibold mb-3 text-sm">Appearance</h2>
        <div className="flex gap-2">
          {[
            { key: "dark", label: "Dark", icon: Moon },
            { key: "light", label: "Light", icon: Sun },
            { key: "auto", label: "Auto", icon: SunMoon },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setPref(key as any)}
              className={`flex-1 flex flex-col items-center gap-2 p-4 rounded-xl border transition-colors ${
                pref === key ? "border-[var(--color-cyan)]/50 bg-white/[0.06]" : "border-white/10 hover:bg-white/[0.03]"
              }`}
            >
              <Icon size={18} />
              <span className="text-xs">{label}</span>
            </button>
          ))}
        </div>
      </GlassCard>

      <GlassCard delay={0.05}>
        <h2 className="font-display font-semibold mb-3 text-sm">Data</h2>
        <p className="text-sm ink-muted mb-3">
          This demo stores everything in memory for the session. Export a snapshot any time, or wire up the backend
          described in the architecture doc to persist it for real.
        </p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportData}><Download size={15} /> Export JSON</Button>
          <Button variant="outline" disabled><Upload size={15} /> Import (coming soon)</Button>
        </div>
      </GlassCard>

      <GlassCard delay={0.1}>
        <h2 className="font-display font-semibold mb-3 text-sm">Notifications</h2>
        <div className="space-y-2 text-sm">
          {["Task due reminders", "Habit streak alerts", "Daily digest at 8 AM"].map((label) => (
            <label key={label} className="flex items-center justify-between p-2.5 rounded-xl hover:bg-white/[0.03]">
              {label}
              <input type="checkbox" defaultChecked className="accent-violet-500 w-4 h-4" />
            </label>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}
