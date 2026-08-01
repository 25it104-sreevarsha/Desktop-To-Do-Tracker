import { format, subDays } from "date-fns";
import { useMemo } from "react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import GlassCard from "../components/ui/GlassCard";
import { useAppState } from "../context/AppStateContext";
import { priorityColor } from "../utils/helpers";

const tooltipStyle = { background: "#10141f", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 12 };

export default function Analytics() {
  const { tasks, habits } = useAppState();

  const weekly = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = subDays(new Date(), 6 - i);
      const key = format(d, "yyyy-MM-dd");
      const completed = tasks.filter((t) => t.status === "Completed" && t.dueDate === key).length;
      const habitsDone = habits.filter((h) => h.history.includes(key)).length;
      return { day: format(d, "EEE"), completed, habitsDone };
    });
  }, [tasks, habits]);

  const byCategory = useMemo(() => {
    const c: Record<string, number> = {};
    tasks.forEach((t) => (c[t.category] = (c[t.category] || 0) + 1));
    return Object.entries(c).map(([name, value]) => ({ name, value }));
  }, [tasks]);

  const byPriority = useMemo(() => {
    const c: Record<string, number> = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    tasks.forEach((t) => (c[t.priority] += 1));
    return Object.entries(c).map(([name, value]) => ({ name, value }));
  }, [tasks]);

  const palette = ["#7c6cff", "#4cd3c2", "#ff6fa5", "#ffb454", "#22c55e", "#60a5fa"];

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <h1 className="font-display text-2xl font-semibold">Analytics</h1>

      <div className="grid md:grid-cols-2 gap-5">
        <GlassCard>
          <h2 className="font-display font-semibold text-sm mb-3">Weekly completion trend</h2>
          <div className="h-56">
            <ResponsiveContainer>
              <AreaChart data={weekly}>
                <defs>
                  <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7c6cff" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#7c6cff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="day" stroke="rgba(255,255,255,0.4)" fontSize={11} />
                <YAxis stroke="rgba(255,255,255,0.4)" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="completed" stroke="#7c6cff" fill="url(#areaFill)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard delay={0.05}>
          <h2 className="font-display font-semibold text-sm mb-3">Habit consistency</h2>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={weekly}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="day" stroke="rgba(255,255,255,0.4)" fontSize={11} />
                <YAxis stroke="rgba(255,255,255,0.4)" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="habitsDone" fill="#4cd3c2" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard delay={0.1}>
          <h2 className="font-display font-semibold text-sm mb-3">Tasks by category</h2>
          <div className="h-56">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={byCategory} dataKey="value" nameKey="name" innerRadius={40} outerRadius={75} paddingAngle={2}>
                  {byCategory.map((_, i) => <Cell key={i} fill={palette[i % palette.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard delay={0.15}>
          <h2 className="font-display font-semibold text-sm mb-3">Tasks by priority</h2>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={byPriority} layout="vertical">
                <CartesianGrid stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis type="number" stroke="rgba(255,255,255,0.4)" fontSize={11} allowDecimals={false} />
                <YAxis type="category" dataKey="name" stroke="rgba(255,255,255,0.4)" fontSize={11} width={70} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                  {byPriority.map((p) => <Cell key={p.name} fill={priorityColor[p.name as keyof typeof priorityColor]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
