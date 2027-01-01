import { AnimatePresence, motion } from "framer-motion";
import { Undo2, X } from "lucide-react";
import { useAppState } from "../../context/AppStateContext";

export default function UndoToast() {
  const { undoToast, triggerUndo, dismissUndo } = useAppState();

  return (
    <div className="fixed bottom-5 right-5 z-50 pointer-events-none">
      <AnimatePresence>
        {undoToast && (
          <motion.div
            key={undoToast.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto glass-strong rounded-2xl px-4 py-3 flex items-center gap-3 shadow-2xl border border-white/15 max-w-sm"
          >
            <span className="text-xs sm:text-sm truncate">{undoToast.label}</span>
            <button
              onClick={triggerUndo}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 text-[var(--color-cyan)] transition-colors shrink-0"
            >
              <Undo2 size={13} /> Undo
            </button>
            <button onClick={dismissUndo} className="p-1 rounded-lg ink-muted hover:text-current transition-colors">
              <X size={13} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
