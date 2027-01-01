import { useMemo, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Plus, RotateCcw, Star } from "lucide-react";
import GlassCard from "../components/ui/GlassCard";
import { Chip } from "../components/ui/Chip";
import Button from "../components/ui/Button";
import Modal from "../components/ui/Modal";
import { useAppState } from "../context/AppStateContext";
import type { LeetcodeProblem } from "../types";

const diffColor: Record<string, string> = { Easy: "#4cd3c2", Medium: "#ffb454", Hard: "#ff6fa5" };

export default function Leetcode() {
  const { leetcode, addLeetcode, logicalToday } = useAppState();
  const [open, setOpen] = useState(false);

  const counts = useMemo(() => {
    const c = { Easy: 0, Medium: 0, Hard: 0 } as Record<string, number>;
    leetcode.forEach((p) => (c[p.difficulty] += 1));
    return Object.entries(c).map(([name, value]) => ({ name, value }));
  }, [leetcode]);

  const topics = useMemo(() => {
    const c: Record<string, number> = {};
    leetcode.forEach((p) => (c[p.topic] = (c[p.topic] || 0) + 1));
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  }, [leetcode]);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold">LeetCode Tracker</h1>
          <p className="ink-muted text-sm">{leetcode.length} problems logged</p>
        </div>
        <Button size="sm" onClick={() => setOpen(true)}><Plus size={16} /> Log problem</Button>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        <GlassCard>
          <h2 className="font-display font-semibold mb-2 text-sm">Difficulty split</h2>
          <div className="h-40">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={counts} dataKey="value" nameKey="name" innerRadius={35} outerRadius={60} paddingAngle={3}>
                  {counts.map((c) => <Cell key={c.name} fill={diffColor[c.name]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "#10141f", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-3 text-xs mt-1">
            {counts.map((c) => (
              <span key={c.name} className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full" style={{ background: diffColor[c.name] }} /> {c.name} {c.value}
              </span>
            ))}
          </div>
        </GlassCard>

        <GlassCard delay={0.05}>
          <h2 className="font-display font-semibold mb-2 text-sm">Top topics</h2>
          <div className="space-y-2">
            {topics.slice(0, 6).map(([topic, count]) => (
              <div key={topic} className="flex items-center gap-2 text-sm">
                <span className="flex-1 truncate">{topic}</span>
                <div className="w-24 h-1.5 rounded-full bg-white/5 overflow-hidden">
                  <div className="h-full aurora-ring" style={{ width: `${(count / leetcode.length) * 100}%` }} />
                </div>
                <span className="font-mono text-xs w-4 text-right">{count}</span>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard delay={0.1}>
          <h2 className="font-display font-semibold mb-2 text-sm">Revision needed</h2>
          <div className="space-y-2">
            {leetcode.filter((p) => p.needsRevision).map((p) => (
              <div key={p.id} className="flex items-center gap-2 text-sm">
                <RotateCcw size={13} className="text-[var(--color-pink)]" />
                <span className="flex-1 truncate">{p.title}</span>
              </div>
            ))}
            {leetcode.filter((p) => p.needsRevision).length === 0 && (
              <p className="text-sm ink-muted">Nothing flagged — nice.</p>
            )}
          </div>
        </GlassCard>
      </div>

      <GlassCard delay={0.15}>
        <h2 className="font-display font-semibold mb-3 text-sm">Problem log</h2>
        <div className="space-y-1.5">
          {leetcode.map((p) => (
            <div key={p.id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/[0.03] text-sm">
              <Star size={14} className={p.favorite ? "fill-[var(--color-amber)] text-[var(--color-amber)]" : "ink-muted"} />
              <span className="flex-1 truncate">{p.title}</span>
              <Chip>{p.topic}</Chip>
              <Chip color={diffColor[p.difficulty]}>{p.difficulty}</Chip>
              <span className="text-xs ink-muted font-mono w-16 text-right">{p.solvedAt}</span>
            </div>
          ))}
        </div>
      </GlassCard>

      <LogModal open={open} onClose={() => setOpen(false)} onSave={addLeetcode} logicalToday={logicalToday} />
    </div>
  );
}

function LogModal({ open, onClose, onSave, logicalToday }: { open: boolean; onClose: () => void; onSave: (p: Omit<LeetcodeProblem, "id">) => void; logicalToday: string }) {
  const [title, setTitle] = useState("");
  const [difficulty, setDifficulty] = useState<LeetcodeProblem["difficulty"]>("Medium");
  const [topic, setTopic] = useState("Arrays");

  function submit() {
    if (!title.trim()) return;
    onSave({ title, difficulty, topic, link: "#", solvedAt: logicalToday, needsRevision: false, favorite: false });
    setTitle("");
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Log a problem">
      <div className="space-y-3">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Problem name"
          className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none" />
        <div className="grid grid-cols-2 gap-2">
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as any)}
            className="bg-white/[0.04] border border-white/10 rounded-xl px-2 py-2 text-xs outline-none">
            {["Easy", "Medium", "Hard"].map((d) => <option key={d}>{d}</option>)}
          </select>
          <select value={topic} onChange={(e) => setTopic(e.target.value)}
            className="bg-white/[0.04] border border-white/10 rounded-xl px-2 py-2 text-xs outline-none">
            {["Arrays", "DP", "Graphs", "Trees", "Greedy", "Binary Search", "Stack", "Queue", "Math", "HashMap", "Sliding Window"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <Button className="w-full" onClick={submit}>Save</Button>
      </div>
    </Modal>
  );
}
