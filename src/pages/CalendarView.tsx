import {
  addMonths, eachDayOfInterval, endOfMonth, endOfWeek,
  format, isSameDay, isSameMonth, isToday, startOfMonth, startOfWeek, subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import GlassCard from "../components/ui/GlassCard";
import { Chip } from "../components/ui/Chip";
import { useAppState } from "../context/AppStateContext";
import { parseLocalDate, priorityColor } from "../utils/helpers";

export default function CalendarView() {
  const { tasks } = useAppState();
  const [cursor, setCursor] = useState(new Date());
  const [selected, setSelected] = useState<Date | null>(new Date());

  const start = startOfWeek(startOfMonth(cursor));
  const end = endOfWeek(endOfMonth(cursor));
  const days = eachDayOfInterval({ start, end });

  const tasksOn = (d: Date) => tasks.filter((t) => isSameDay(parseLocalDate(t.dueDate), d));
  const selectedTasks = selected ? tasksOn(selected) : [];

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold">Calendar</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => setCursor(subMonths(cursor, 1))} className="p-1.5 rounded-lg glass"><ChevronLeft size={16} /></button>
          <span className="font-display font-medium w-32 text-center">{format(cursor, "MMMM yyyy")}</span>
          <button onClick={() => setCursor(addMonths(cursor, 1))} className="p-1.5 rounded-lg glass"><ChevronRight size={16} /></button>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        <GlassCard className="md:col-span-2">
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] ink-muted mb-2 font-mono">
            {["Su","Mo","Tu","We","Th","Fr","Sa"].map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const dTasks = tasksOn(d);
              const inMonth = isSameMonth(d, cursor);
              const isSel = selected && isSameDay(d, selected);
              return (
                <button
                  key={d.toISOString()}
                  onClick={() => setSelected(d)}
                  className={`aspect-square rounded-xl p-1.5 text-left text-xs flex flex-col gap-1 transition-colors border
                    ${isSel ? "border-[var(--color-cyan)]/50 bg-white/[0.06]" : "border-white/5 hover:bg-white/[0.04]"}
                    ${!inMonth ? "opacity-30" : ""}`}
                >
                  <span className={`font-mono ${isToday(d) ? "aurora-text font-bold" : ""}`}>{format(d, "d")}</span>
                  <div className="flex gap-0.5 flex-wrap">
                    {dTasks.slice(0, 3).map((t) => (
                      <span key={t.id} className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: priorityColor[t.priority] }} />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </GlassCard>

        <GlassCard delay={0.05}>
          <h2 className="font-display font-semibold mb-3">{selected ? format(selected, "EEEE, MMM d") : "Select a day"}</h2>
          <div className="space-y-2">
            {selectedTasks.length === 0 && <p className="text-sm ink-muted">Nothing scheduled.</p>}
            {selectedTasks.map((t) => (
              <div key={t.id} className="p-2.5 rounded-xl bg-white/[0.03] space-y-1">
                <div className="text-sm truncate">{t.title}</div>
                <div className="flex items-center gap-1.5">
                  <Chip color={priorityColor[t.priority]}>{t.priority}</Chip>
                  <Chip>{t.category}</Chip>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
