import { useEffect, useState } from "react";
import { useAppState } from "../../context/AppStateContext";
import type { Category, Priority } from "../../types";
import { CATEGORIES, PRIORITIES } from "../../utils/constants";
import Button from "../ui/Button";
import Modal from "../ui/Modal";

export default function QuickAddModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addTask, logicalToday } = useAppState();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("Personal");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [dueDate, setDueDate] = useState(logicalToday);

  useEffect(() => {
    if (open) setDueDate(logicalToday);
  }, [open, logicalToday]);

  function submit() {
    if (!title.trim()) return;
    addTask({
      title: title.trim(),
      category,
      priority,
      status: "Pending",
      dueDate,
      progress: 0,
      pinned: false,
      favorite: false,
      subtasks: [],
    });
    setTitle("");
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Quick add task">
      <div className="space-y-3">
        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="What do you need to do?"
          className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[var(--color-cyan)]/50"
        />
        <div className="grid grid-cols-3 gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            className="bg-white/[0.04] border border-white/10 rounded-xl px-2 py-2 text-xs outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
            className="bg-white/[0.04] border border-white/10 rounded-xl px-2 py-2 text-xs outline-none"
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="bg-white/[0.04] border border-white/10 rounded-xl px-2 py-2 text-xs outline-none"
          />
        </div>
        <Button className="w-full" onClick={submit}>Add task</Button>
      </div>
    </Modal>
  );
}
