import { CheckCircle2, Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Button from "../components/ui/Button";
import GlassCard from "../components/ui/GlassCard";
import ProgressRing from "../components/ui/ProgressRing";
import { useAppState } from "../context/AppStateContext";

const MODES = {
  focus: { label: "Focus", minutes: 25 },
  short: { label: "Short break", minutes: 5 },
  long: { label: "Long break", minutes: 15 },
} as const;

type ModeKey = keyof typeof MODES;

export default function Pomodoro() {
  const [searchParams] = useSearchParams();
  const routineId = searchParams.get("routine");
  const customMins = Number(searchParams.get("minutes") || 0);

  const { addXp, routines, toggleRoutineComplete, logicalToday } = useAppState();
  const linkedRoutine = routineId ? routines.find((r) => r.id === routineId) ?? null : null;
  const focusMinutes = customMins >= 5 && customMins <= 180 ? customMins : MODES.focus.minutes;

  const [mode, setMode] = useState<ModeKey>("focus");
  const [secondsLeft, setSecondsLeft] = useState(focusMinutes * 60);
  const [running, setRunning] = useState(false);
  const [sessionsDone, setSessionsDone] = useState(0);
  const tickRef = useRef<number | null>(null);

  const total = (mode === "focus" ? focusMinutes : MODES[mode].minutes) * 60;

  useEffect(() => {
    setMode("focus");
    setSecondsLeft(focusMinutes * 60);
    setRunning(false);
  }, [focusMinutes, routineId]);

  useEffect(() => {
    if (running) {
      tickRef.current = window.setInterval(() => {
        setSecondsLeft((s) => {
          if (s <= 1) {
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [running]);

  useEffect(() => {
    if (running && secondsLeft === 0) {
      handleComplete();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, running]);

  function handleComplete() {
    setRunning(false);
    if (mode === "focus") {
      setSessionsDone((n) => n + 1);
      addXp(20);
      if (linkedRoutine && (linkedRoutine.progressByDay[logicalToday] ?? 0) < linkedRoutine.targetCount) {
        toggleRoutineComplete(linkedRoutine.id);
      }
      const nextMode: ModeKey = sessionsDone % 4 === 3 ? "long" : "short";
      setMode(nextMode);
      setSecondsLeft(MODES[nextMode].minutes * 60);
    } else {
      setMode("focus");
      setSecondsLeft(focusMinutes * 60);
    }
  }

  function switchMode(m: ModeKey) {
    setMode(m);
    setSecondsLeft((m === "focus" ? focusMinutes : MODES[m].minutes) * 60);
    setRunning(false);
  }

  function reset() {
    setSecondsLeft(total);
    setRunning(false);
  }

  const pct = 100 - (secondsLeft / total) * 100;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold">Focus Timer</h1>
        {linkedRoutine && (
          <p className="text-sm text-[var(--color-cyan)] mt-1 flex items-center gap-1.5">
            <CheckCircle2 size={14} /> Linked to: {linkedRoutine.emoji} {linkedRoutine.title} ({focusMinutes}m — auto-ticks when done)
          </p>
        )}
      </div>

      <GlassCard strong hover={false} className="flex flex-col items-center gap-6 py-10">
        <div className="glass rounded-xl p-1 flex gap-1">
          {(Object.keys(MODES) as ModeKey[]).map((m) => (
            <button
              key={m}
              onClick={() => switchMode(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                mode === m ? "bg-white/10" : "ink-muted hover:text-current"
              }`}
            >
              {m === "focus" ? `Focus (${focusMinutes}m)` : MODES[m].label}
            </button>
          ))}
        </div>

        <ProgressRing progress={pct} size={220} strokeWidth={10}>
          <div className="text-center">
            <div className="font-display text-5xl font-bold tabular-nums">{mm}:{ss}</div>
            <div className="text-xs ink-muted mt-1">{MODES[mode].label}</div>
          </div>
        </ProgressRing>

        <div className="flex items-center gap-3">
          <button onClick={reset} className="p-3 rounded-xl glass hover:bg-white/10 transition-colors">
            <RotateCcw size={18} />
          </button>
          <Button size="md" onClick={() => setRunning((r) => !r)} className="w-32">
            {running ? <><Pause size={16} /> Pause</> : <><Play size={16} /> Start</>}
          </Button>
          <button onClick={handleComplete} className="p-3 rounded-xl glass hover:bg-white/10 transition-colors" title="Complete now">
            <SkipForward size={18} />
          </button>
        </div>

        <p className="text-sm ink-muted font-mono">{sessionsDone} focus sessions completed this sitting</p>
      </GlassCard>
    </div>
  );
}
