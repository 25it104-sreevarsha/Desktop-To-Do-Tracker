import { format, subDays } from "date-fns";
import { Flame } from "lucide-react";
import GlassCard from "../components/ui/GlassCard";
import { useAppState } from "../context/AppStateContext";

const colorMap: Record<string, string> = {
  cyan: "var(--color-cyan)",
  violet: "var(--color-violet)",
  pink: "var(--color-pink)",
  amber: "var(--color-amber)",
};

export default function Habits() {
  const { habits, toggleHabitToday } = useAppState();
  const days = Array.from({ length: 30 }, (_, i) => subDays(new Date(), 29 - i));
  const todayStr = format(new Date(), "yyyy-MM-dd");

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <h1 className="font-display text-2xl font-semibold">Habits</h1>
      <div className="grid gap-4">
        {habits.map((h) => {
          const doneToday = h.history.includes(todayStr);
          const streak = currentStreak(h.history);
          return (
            <GlassCard key={h.id} className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-3 w-48">
                <span className="text-2xl">{h.emoji}</span>
                <div>
                  <div className="font-medium text-sm">{h.name}</div>
                  <div className="text-xs ink-muted flex items-center gap-1">
                    <Flame size={11} className="text-[var(--color-amber)]" /> {streak} day streak
                  </div>
                </div>
              </div>

              <div className="flex-1 flex gap-[3px] min-w-[280px]">
                {days.map((d) => {
                  const key = format(d, "yyyy-MM-dd");
                  const active = h.history.includes(key);
                  return (
                    <div
                      key={key}
                      title={key}
                      className="flex-1 aspect-square rounded-[3px]"
                      style={{
                        backgroundColor: active ? colorMap[h.color] : "rgba(255,255,255,0.06)",
                        opacity: active ? 0.9 : 1,
                      }}
                    />
                  );
                })}
              </div>

              <button
                onClick={() => toggleHabitToday(h.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  doneToday
                    ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-400"
                    : "border-white/10 hover:bg-white/5"
                }`}
              >
                {doneToday ? "Done today" : "Mark done"}
              </button>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}

function currentStreak(history: string[]): number {
  let streak = 0;
  let d = new Date();
  while (history.includes(format(d, "yyyy-MM-dd"))) {
    streak++;
    d = subDays(d, 1);
  }
  return streak;
}
