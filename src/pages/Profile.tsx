import { Award, Flame, User, Zap } from "lucide-react";
import GlassCard from "../components/ui/GlassCard";
import ProgressRing from "../components/ui/ProgressRing";
import { useAppState } from "../context/AppStateContext";

export default function Profile() {
  const { profile, tasks, habits } = useAppState();
  const xpPct = Math.round((profile.xp / profile.xpToNext) * 100);
  const completed = tasks.filter((t) => t.status === "Completed").length;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <GlassCard strong className="relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full aurora-ring opacity-20 blur-3xl" />
        <div className="relative flex items-center gap-6 flex-wrap">
          <ProgressRing progress={xpPct} size={110} strokeWidth={7}>
            <div className="w-20 h-20 rounded-full aurora-ring flex items-center justify-center">
              <User size={32} className="text-white" />
            </div>
          </ProgressRing>
          <div>
            <h1 className="font-display text-2xl font-semibold">{profile.name}</h1>
            <p className="ink-muted text-sm font-mono">{profile.handle}</p>
            <div className="flex items-center gap-4 mt-2 text-sm">
              <span className="flex items-center gap-1"><Zap size={14} className="text-[var(--color-violet)]" /> Level {profile.level}</span>
              <span className="flex items-center gap-1"><Flame size={14} className="text-[var(--color-amber)]" /> {profile.streak}d streak</span>
            </div>
            <div className="w-56 h-1.5 rounded-full bg-white/5 overflow-hidden mt-3">
              <div className="h-full aurora-ring" style={{ width: `${xpPct}%` }} />
            </div>
            <p className="text-[11px] ink-muted mt-1 font-mono">{profile.xp} / {profile.xpToNext} XP to level {profile.level + 1}</p>
          </div>
        </div>
      </GlassCard>

      <div className="grid md:grid-cols-3 gap-5">
        <Stat label="Tasks completed" value={completed} />
        <Stat label="Longest streak" value={`${profile.longestStreak}d`} />
        <Stat label="Habits tracked" value={habits.length} />
      </div>

      <GlassCard delay={0.1}>
        <h2 className="font-display font-semibold mb-3 flex items-center gap-2"><Award size={16} className="text-[var(--color-amber)]" /> Achievements</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {profile.achievements.map((a) => (
            <div key={a} className="glass rounded-xl p-4 text-center space-y-2">
              <div className="w-10 h-10 mx-auto rounded-full aurora-ring flex items-center justify-center">
                <Award size={16} className="text-white" />
              </div>
              <div className="text-xs font-medium">{a}</div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <GlassCard className="text-center">
      <div className="font-display text-2xl font-bold aurora-text">{value}</div>
      <div className="text-xs ink-muted mt-1">{label}</div>
    </GlassCard>
  );
}
