import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import GlassCard from "../components/ui/GlassCard";
import { Chip } from "../components/ui/Chip";
import Button from "../components/ui/Button";
import Modal from "../components/ui/Modal";
import { useAppState } from "../context/AppStateContext";

export default function Notes() {
  const { notes, addNote, deleteNote } = useAppState();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tag, setTag] = useState("general");

  function submit() {
    if (!title.trim()) return;
    addNote({ title, content, tag });
    setTitle(""); setContent("");
    setOpen(false);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold">Notes</h1>
        <Button size="sm" onClick={() => setOpen(true)}><Plus size={16} /> New note</Button>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {notes.map((n, i) => (
          <GlassCard key={n.id} delay={i * 0.03} className="space-y-2 flex flex-col">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-medium text-sm">{n.title}</h3>
              <button onClick={() => deleteNote(n.id)}><Trash2 size={14} className="ink-muted hover:text-red-400" /></button>
            </div>
            <p className="text-sm ink-muted line-clamp-4 flex-1">{n.content}</p>
            <div className="flex items-center justify-between pt-1">
              <Chip>{n.tag}</Chip>
              <span className="text-[11px] ink-muted font-mono">{n.updatedAt}</span>
            </div>
          </GlassCard>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="New note">
        <div className="space-y-3">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Note title"
            className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none" />
          <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Write in markdown…"
            rows={5} className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none resize-none" />
          <input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="tag"
            className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-xs outline-none font-mono" />
          <Button className="w-full" onClick={submit}>Save note</Button>
        </div>
      </Modal>
    </div>
  );
}
