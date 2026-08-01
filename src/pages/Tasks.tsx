import { format } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Circle, LayoutList, Pin, Plus, Star, Trash2, Kanban } from "lucide-react";
import { useMemo, useState } from "react";
import GlassCard from "../components/ui/GlassCard";
import { Chip } from "../components/ui/Chip";
import Button from "../components/ui/Button";
import Modal from "../components/ui/Modal";
import { useAppState } from "../context/AppStateContext";
import type { Category, Priority, Task, TaskStatus } from "../types";
import { priorityColor } from "../utils/helpers";

const categories: Category[] = [
  "Personal", "College", "Leetcode", "Hackerrank", "NPTEL", "Internship",
  "Hackathon", "Certification", "Placement", "Health", "Finance", "Family", "Projects",
];
const priorities: Priority[] = ["Low", "Medium", "High", "Critical"];
const statuses: TaskStatus[] = ["Pending", "In Progress", "Completed", "Cancelled", "On Hold"];

export default function Tasks() {
  const { tasks, addTask, updateTask, deleteTask, toggleSubtask } = useAppState();
  const [view, setView] = useState<"list" | "kanban">("list");
  const [filterCat, setFilterCat] = useState<Category | "All">("All");
  const [createOpen, setCreateOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = useMemo(
    () => tasks.filter((t) => filterCat === "All" || t.category === filterCat),
    [tasks, filterCat]
  );

  const pinned = filtered.filter((t) => t.pinned);
  const rest = filtered.filter((t) => !t.pinned);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold">Tasks</h1>
          <p className="ink-muted text-sm">{filtered.length} tasks · {filtered.filter(t=>t.status==="Completed").length} completed</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value as Category | "All")}
            className="bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-xs outline-none"
          >
            <option value="All">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="glass rounded-xl p-1 flex gap-1">
            <button onClick={() => setView("list")} className={`p-1.5 rounded-lg ${view === "list" ? "bg-white/10" : ""}`}>
              <LayoutList size={16} />
            </button>
            <button onClick={() => setView("kanban")} className={`p-1.5 rounded-lg ${view === "kanban" ? "bg-white/10" : ""}`}>
              <Kanban size={16} />
            </button>
          </div>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus size={16} /> New task
          </Button>
        </div>
      </div>

      {view === "list" ? (
        <div className="space-y-4">
          {pinned.length > 0 && (
            <GlassCard>
              <div className="flex items-center gap-2 mb-2 text-xs ink-muted uppercase tracking-wide">
                <Pin size={12} /> Pinned
              </div>
              <div className="space-y-2">
                {pinned.map((t) => (
                  <TaskRow
                    key={t.id}
                    task={t}
                    expanded={expanded === t.id}
                    onExpand={() => setExpanded(expanded === t.id ? null : t.id)}
                    onToggleStatus={() => updateTask(t.id, { status: t.status === "Completed" ? "Pending" : "Completed" })}
                    onToggleSubtask={(sid) => toggleSubtask(t.id, sid)}
                    onDelete={() => deleteTask(t.id)}
                    onPin={() => updateTask(t.id, { pinned: !t.pinned })}
                    onFavorite={() => updateTask(t.id, { favorite: !t.favorite })}
                  />
                ))}
              </div>
            </GlassCard>
          )}
          <GlassCard delay={0.05}>
            <div className="space-y-2">
              {rest.map((t) => (
                <TaskRow
                  key={t.id}
                  task={t}
                  expanded={expanded === t.id}
                  onExpand={() => setExpanded(expanded === t.id ? null : t.id)}
                  onToggleStatus={() => updateTask(t.id, { status: t.status === "Completed" ? "Pending" : "Completed" })}
                  onToggleSubtask={(sid) => toggleSubtask(t.id, sid)}
                  onDelete={() => deleteTask(t.id)}
                  onPin={() => updateTask(t.id, { pinned: !t.pinned })}
                  onFavorite={() => updateTask(t.id, { favorite: !t.favorite })}
                />
              ))}
              {rest.length === 0 && pinned.length === 0 && (
                <p className="text-sm ink-muted text-center py-8">No tasks in this category yet.</p>
              )}
            </div>
          </GlassCard>
        </div>
      ) : (
        <div className="grid md:grid-cols-5 gap-3">
          {statuses.map((s) => (
            <div key={s} className="glass rounded-2xl p-3 min-h-[200px]">
              <div className="text-xs font-medium ink-muted mb-3 flex items-center justify-between">
                {s} <span className="font-mono">{filtered.filter((t) => t.status === s).length}</span>
              </div>
              <div className="space-y-2">
                {filtered.filter((t) => t.status === s).map((t) => (
                  <motion.div
                    key={t.id}
                    layout
                    className="glass rounded-xl p-2.5 text-xs space-y-1.5"
                  >
                    <div className="truncate font-medium">{t.title}</div>
                    <div className="flex items-center justify-between">
                      <Chip color={priorityColor[t.priority]}>{t.priority}</Chip>
                      <select
                        value={t.status}
                        onChange={(e) => updateTask(t.id, { status: e.target.value as TaskStatus })}
                        className="bg-white/[0.06] rounded px-1 py-0.5 text-[10px] outline-none"
                      >
                        {statuses.map((st) => <option key={st} value={st}>{st}</option>)}
                      </select>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <CreateTaskModal open={createOpen} onClose={() => setCreateOpen(false)} onCreate={addTask} />
    </div>
  );
}

function TaskRow({
  task, expanded, onExpand, onToggleStatus, onToggleSubtask, onDelete, onPin, onFavorite,
}: {
  task: Task;
  expanded: boolean;
  onExpand: () => void;
  onToggleStatus: () => void;
  onToggleSubtask: (id: string) => void;
  onDelete: () => void;
  onPin: () => void;
  onFavorite: () => void;
}) {
  return (
    <div className="rounded-xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 transition-colors">
      <div className="flex items-center gap-3 p-3 cursor-pointer" onClick={onExpand}>
        <button onClick={(e) => { e.stopPropagation(); onToggleStatus(); }}>
          {task.status === "Completed" ? (
            <CheckCircle2 size={18} className="text-emerald-400" />
          ) : (
            <Circle size={18} className="ink-muted" />
          )}
        </button>
        <span className={`flex-1 text-sm truncate ${task.status === "Completed" ? "line-through ink-muted" : ""}`}>
          {task.title}
        </span>
        <Chip>{task.category}</Chip>
        <Chip color={priorityColor[task.priority]}>{task.priority}</Chip>
        <span className="text-xs ink-muted font-mono w-16 text-right">{format(new Date(task.dueDate), "MMM d")}</span>
        <button onClick={(e) => { e.stopPropagation(); onFavorite(); }}>
          <Star size={15} className={task.favorite ? "fill-[var(--color-amber)] text-[var(--color-amber)]" : "ink-muted"} />
        </button>
        <button onClick={(e) => { e.stopPropagation(); onPin(); }}>
          <Pin size={15} className={task.pinned ? "fill-[var(--color-violet)] text-[var(--color-violet)]" : "ink-muted"} />
        </button>
        <button onClick={(e) => { e.stopPropagation(); onDelete(); }}>
          <Trash2 size={15} className="ink-muted hover:text-red-400" />
        </button>
      </div>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-1 space-y-2">
              {task.description && <p className="text-sm ink-muted">{task.description}</p>}
              <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
                <div className="h-full aurora-ring" style={{ width: `${task.progress}%` }} />
              </div>
              {task.subtasks.length > 0 && (
                <div className="space-y-1 pt-1">
                  {task.subtasks.map((s) => (
                    <label key={s.id} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={s.done} onChange={() => onToggleSubtask(s.id)} className="accent-violet-500" />
                      <span className={s.done ? "line-through ink-muted" : ""}>{s.title}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CreateTaskModal({
  open, onClose, onCreate,
}: { open: boolean; onClose: () => void; onCreate: (t: Omit<Task, "id" | "createdAt">) => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category>("Personal");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [dueDate, setDueDate] = useState(format(new Date(), "yyyy-MM-dd"));

  function submit() {
    if (!title.trim()) return;
    onCreate({
      title: title.trim(), description, category, priority, dueDate,
      status: "Pending", progress: 0, pinned: false, favorite: false, subtasks: [],
    });
    setTitle(""); setDescription("");
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Create task">
      <div className="space-y-3">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task title"
          className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none" />
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description (markdown supported)"
          rows={3} className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none resize-none" />
        <div className="grid grid-cols-3 gap-2">
          <select value={category} onChange={(e) => setCategory(e.target.value as Category)}
            className="bg-white/[0.04] border border-white/10 rounded-xl px-2 py-2 text-xs outline-none">
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}
            className="bg-white/[0.04] border border-white/10 rounded-xl px-2 py-2 text-xs outline-none">
            {priorities.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
            className="bg-white/[0.04] border border-white/10 rounded-xl px-2 py-2 text-xs outline-none" />
        </div>
        <Button className="w-full" onClick={submit}>Create task</Button>
      </div>
    </Modal>
  );
}
