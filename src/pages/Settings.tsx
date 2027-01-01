import { Download, Moon, RotateCcw, Sun, SunMoon, Upload } from "lucide-react";
import { useRef, useState } from "react";
import Button from "../components/ui/Button";
import GlassCard from "../components/ui/GlassCard";
import { useAppState } from "../context/AppStateContext";
import { useTheme } from "../context/ThemeContext";

export default function Settings() {
  const { pref, setPref } = useTheme();
  const { settings, updateSettings, exportSnapshot, importSnapshot, resetDemoData } = useAppState();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  function exportData() {
    const blob = new Blob([exportSnapshot()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lifeos-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg("Backup exported successfully.");
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importSnapshot(String(reader.result || ""));
      setStatusMsg(res.ok ? "Backup imported and saved locally!" : res.error || "Import failed.");
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <h1 className="font-display text-2xl font-semibold">Settings</h1>

      <GlassCard hover={false}>
        <h2 className="font-display font-semibold mb-3 text-sm">Appearance</h2>
        <div className="flex gap-2">
          {[
            { key: "dark", label: "Dark", icon: Moon },
            { key: "light", label: "Light", icon: Sun },
            { key: "auto", label: "Auto", icon: SunMoon },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setPref(key as "dark" | "light" | "auto")}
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

      <GlassCard delay={0.04} hover={false}>
        <h2 className="font-display font-semibold mb-2 text-sm">Daily Reset & Desktop Widget</h2>
        <p className="text-xs ink-muted mb-4">
          Studying past midnight? Choose what hour your "new day" starts so daily routines don't reset early.
        </p>
        <div className="space-y-4 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span>New day starts at</span>
            <select
              value={settings.dayStartHour}
              onChange={(e) => updateSettings({ dayStartHour: Number(e.target.value) })}
              className="bg-white/[0.04] border border-white/10 rounded-xl px-3 py-1.5 text-xs outline-none font-mono"
            >
              {[0, 1, 2, 3, 4, 5, 6].map((h) => (
                <option key={h} value={h}>
                  {h === 0 ? "12:00 AM (Midnight)" : `${h}:00 AM`}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span>Widget glass opacity</span>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={0.5}
                max={1}
                step={0.02}
                value={settings.widgetOpacity}
                onChange={(e) => updateSettings({ widgetOpacity: Number(e.target.value) })}
                className="accent-cyan-400 w-28"
              />
              <span className="font-mono text-xs w-10 text-right">
                {Math.round(settings.widgetOpacity * 100)}%
              </span>
            </div>
          </div>

          <label className="flex items-center justify-between cursor-pointer">
            <span>Compact spacing in Desktop Widget</span>
            <input
              type="checkbox"
              checked={settings.widgetCompact}
              onChange={(e) => updateSettings({ widgetCompact: e.target.checked })}
              className="accent-violet-500 w-4 h-4"
            />
          </label>
        </div>
      </GlassCard>

      <GlassCard delay={0.08} hover={false}>
        <h2 className="font-display font-semibold mb-2 text-sm">Local Storage & Backups</h2>
        <p className="text-sm ink-muted mb-3">
          Everything is now saved automatically in your browser and synced live between the Dashboard and the Desktop Widget window.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportData}>
            <Download size={15} /> Export JSON
          </Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload size={15} /> Import JSON
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              resetDemoData();
              setStatusMsg("Reset to default sample data.");
            }}
          >
            <RotateCcw size={15} /> Reset demo data
          </Button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleImportFile} />
        </div>
        {statusMsg && <p className="text-xs text-[var(--color-cyan)] mt-3">{statusMsg}</p>}
      </GlassCard>

      <GlassCard delay={0.12} hover={false}>
        <h2 className="font-display font-semibold mb-3 text-sm">Preferences</h2>
        <div className="space-y-2 text-sm">
          <label className="flex items-center justify-between p-2.5 rounded-xl hover:bg-white/[0.03] cursor-pointer">
            Task due reminders
            <input
              type="checkbox"
              checked={settings.taskReminders}
              onChange={(e) => updateSettings({ taskReminders: e.target.checked })}
              className="accent-violet-500 w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between p-2.5 rounded-xl hover:bg-white/[0.03] cursor-pointer">
            Habit streak alerts
            <input
              type="checkbox"
              checked={settings.habitStreakAlerts}
              onChange={(e) => updateSettings({ habitStreakAlerts: e.target.checked })}
              className="accent-violet-500 w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between p-2.5 rounded-xl hover:bg-white/[0.03] cursor-pointer">
            Daily digest at 8 AM
            <input
              type="checkbox"
              checked={settings.dailyDigest}
              onChange={(e) => updateSettings({ dailyDigest: e.target.checked })}
              className="accent-violet-500 w-4 h-4"
            />
          </label>
        </div>
      </GlassCard>
    </div>
  );
}
