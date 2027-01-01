import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Circle,
  ExternalLink,
  Flame,
  Minus,
  Pin,
  Play,
  Plus,
  Repeat,
  SkipForward,
  Trash2,
  Tv,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import { Chip } from "../components/ui/Chip";
import GlassCard from "../components/ui/GlassCard";
import Modal from "../components/ui/Modal";
import { useAppState } from "../context/AppStateContext";
import type { CoursePlatform, RoutineKind } from "../types";
import { ACCENT_COLORS, COURSE_PLATFORMS, WEEKDAY_SHORT } from "../utils/constants";
import {
  getRoutineProgress,
  getRoutineStreak,
  isRoutineDone,
  isSubjectDoneToday,
  safeExternalUrl,
} from "../utils/helpers";

export default function Routines() {
  const navigate = useNavigate();
  const {
    logicalToday,
    routines,
    addRoutine,
    updateRoutine,
    deleteRoutine,
    incrementRoutine,
    toggleRoutineComplete,
    courses,
    courseOfDay,
    addCourse,
    deleteCourse,
    pinCourseForToday,
    toggleCourseDoneToday,
    timetable,
    subjectOfDay,
    setTimetableMode,
    addSubject,
    updateSubject,
    deleteSubject,
    moveSubject,
    toggleSubjectDoneToday,
    advanceSequenceNow,
  } = useAppState();

  const [routineModal, setRoutineModal] = useState(false);
  const [courseModal, setCourseModal] = useState(false);
  const [subjectModal, setSubjectModal] = useState(false);

  const courseDone = courseOfDay?.completedDay === logicalToday;
  const subDone = isSubjectDoneToday(subjectOfDay, logicalToday);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold">Daily Routines & Timetable</h1>
          <p className="ink-muted text-sm">
            Mandatory routines, Course of the Day & Subject Timetable — auto-populated every day on your Desktop Widget.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setCourseModal(true)}>
            <Tv size={15} /> Add video
          </Button>
          <Button size="sm" variant="outline" onClick={() => setSubjectModal(true)}>
            <BookOpen size={15} /> Add subject
          </Button>
          <Button size="sm" onClick={() => setRoutineModal(true)}>
            <Plus size={15} /> New routine
          </Button>
        </div>
      </div>

      {/* 1. Mandatory Daily Routines */}
      <GlassCard hover={false}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Repeat size={17} className="text-[var(--color-violet)]" />
            <h2 className="font-display font-semibold">Mandatory Daily Routines</h2>
          </div>
          <span className="text-xs ink-muted font-mono">
            {routines.filter((r) => isRoutineDone(r, logicalToday)).length}/{routines.length} done today
          </span>
        </div>

        <div className="space-y-2.5">
          {routines.length === 0 && (
            <p className="text-sm ink-muted py-6 text-center">No routines yet — add your daily non-negotiables.</p>
          )}
          {routines.map((r) => {
            const prog = getRoutineProgress(r, logicalToday);
            const done = isRoutineDone(r, logicalToday);
            const streak = getRoutineStreak(r, logicalToday);
            const pct = Math.min(100, Math.round((prog / r.targetCount) * 100));

            return (
              <div
                key={r.id}
                className="rounded-xl p-3.5 bg-white/[0.025] border border-white/5 hover:border-white/10 transition-colors space-y-2.5"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <button onClick={() => toggleRoutineComplete(r.id)} className="shrink-0">
                    {done ? (
                      <CheckCircle2 size={20} className="text-emerald-400" />
                    ) : (
                      <Circle size={20} className="ink-muted hover:text-current" />
                    )}
                  </button>
                  <span className="text-xl">{r.emoji}</span>
                  <div className="flex-1 min-w-[160px]">
                    <div className={`text-sm font-medium ${done ? "line-through ink-muted" : ""}`}>{r.title}</div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] ink-muted mt-0.5">
                      <span className="flex items-center gap-1 font-mono">
                        <Flame size={11} className="text-[var(--color-amber)]" /> {streak}d streak
                      </span>
                      {r.kind === "counter" && (
                        <span className="font-mono">
                          Goal: {r.targetCount} {r.unitLabel || "times"}/day
                        </span>
                      )}
                      {r.kind === "timed" && r.durationMinutes && (
                        <span className="font-mono">Goal: {r.durationMinutes} min/day</span>
                      )}
                      {r.autoLink === "leetcode" && <Chip color="#7c6cff">auto-syncs with LeetCode</Chip>}
                    </div>
                  </div>

                  {/* Interactive controls */}
                  <div className="flex items-center gap-2">
                    {r.kind === "counter" && (
                      <div className="flex items-center gap-1 glass rounded-xl px-1.5 py-1">
                        <button
                          onClick={() => incrementRoutine(r.id, -1)}
                          className="p-1 rounded-lg hover:bg-white/10 disabled:opacity-30"
                          disabled={prog <= 0}
                          title="Decrease"
                        >
                          <Minus size={13} />
                        </button>
                        <span className="font-mono text-xs px-1.5 min-w-[38px] text-center">
                          {prog}/{r.targetCount}
                        </span>
                        <button
                          onClick={() => incrementRoutine(r.id, 1)}
                          className="p-1 rounded-lg hover:bg-white/10 disabled:opacity-30 text-[var(--color-cyan)]"
                          disabled={prog >= r.targetCount}
                          title="Add 1"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    )}

                    {r.kind === "timed" && r.durationMinutes && !done && (
                      <button
                        onClick={() => navigate(`/pomodoro?routine=${r.id}&minutes=${r.durationMinutes}`)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs bg-white/[0.06] hover:bg-white/10 border border-white/10 transition-colors"
                      >
                        <Play size={12} /> Start {r.durationMinutes}m
                      </button>
                    )}

                    <button
                      onClick={() => updateRoutine(r.id, { mandatory: !r.mandatory })}
                      title={r.mandatory ? "Mandatory on desktop widget" : "Optional routine"}
                      className={`p-1.5 rounded-lg border transition-colors ${
                        r.mandatory
                          ? "border-[var(--color-violet)]/40 bg-[var(--color-violet)]/15 text-[var(--color-violet)]"
                          : "border-white/10 ink-muted"
                      }`}
                    >
                      <Pin size={14} />
                    </button>

                    <button
                      onClick={() => deleteRoutine(r.id)}
                      className="p-1.5 rounded-lg ink-muted hover:text-red-400 transition-colors"
                      title="Delete routine"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {r.kind === "counter" && (
                  <div className="flex items-center gap-1.5 pl-9">
                    {Array.from({ length: r.targetCount }).map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          const target = idx + 1;
                          const delta = target === prog ? -1 : target - prog;
                          incrementRoutine(r.id, delta);
                        }}
                        className="h-2 flex-1 max-w-[52px] rounded-full transition-all"
                        style={{
                          backgroundColor: idx < prog ? ACCENT_COLORS[r.color] : "rgba(255,255,255,0.08)",
                          opacity: idx < prog ? 0.95 : 1,
                        }}
                        title={`Set to ${idx + 1}/${r.targetCount}`}
                      />
                    ))}
                    <span className="text-[10px] font-mono ink-muted ml-2">{pct}%</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </GlassCard>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* 2. Course / Video of the Day */}
        <GlassCard hover={false} delay={0.05} className="flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Tv size={17} className="text-[var(--color-cyan)]" />
              <h2 className="font-display font-semibold">Course / Video of the Day</h2>
            </div>
            <button
              onClick={() => setCourseModal(true)}
              className="text-xs text-[var(--color-cyan)] hover:underline"
            >
              + Add / set today
            </button>
          </div>

          {courseOfDay ? (
            <div className="rounded-xl p-4 bg-white/[0.04] border border-white/10 mb-4 space-y-2">
              <div className="flex items-start gap-3">
                <button onClick={() => toggleCourseDoneToday(courseOfDay.id)} className="mt-0.5 shrink-0">
                  {courseDone ? (
                    <CheckCircle2 size={20} className="text-emerald-400" />
                  ) : (
                    <Circle size={20} className="ink-muted" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Chip color="#4cd3c2">{courseOfDay.platform}</Chip>
                    {courseDone && <Chip color="#22c55e">Watched today</Chip>}
                  </div>
                  <div className={`font-medium text-sm ${courseDone ? "line-through ink-muted" : ""}`}>
                    {courseOfDay.title}
                  </div>
                  {courseOfDay.notes && <p className="text-xs ink-muted mt-1">{courseOfDay.notes}</p>}
                </div>
                {safeExternalUrl(courseOfDay.url) && (
                  <a
                    href={safeExternalUrl(courseOfDay.url)!}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/10 transition-colors shrink-0"
                    title="Open video/course link"
                  >
                    <ExternalLink size={15} />
                  </a>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm ink-muted py-4 text-center">No video picked for today yet.</p>
          )}

          <div className="text-xs ink-muted uppercase tracking-wide mb-2">Watchlist Queue</div>
          <div className="space-y-1.5 flex-1">
            {courses
              .filter((c) => c.id !== courseOfDay?.id)
              .map((c) => {
                const url = safeExternalUrl(c.url);
                return (
                  <div
                    key={c.id}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] border border-white/5 text-sm"
                  >
                    <Chip>{c.platform}</Chip>
                    <span className={`flex-1 truncate text-xs sm:text-sm ${c.completedDay ? "line-through ink-muted" : ""}`}>
                      {c.title}
                    </span>
                    {url && (
                      <a href={url} target="_blank" rel="noreferrer" className="ink-muted hover:text-current">
                        <ExternalLink size={13} />
                      </a>
                    )}
                    <button
                      onClick={() => pinCourseForToday(c.id)}
                      className="text-[11px] px-2 py-1 rounded-lg bg-white/[0.06] hover:bg-white/10 shrink-0"
                    >
                      Set today
                    </button>
                    <button onClick={() => deleteCourse(c.id)} className="ink-muted hover:text-red-400">
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}
          </div>
        </GlassCard>

        {/* 3. Subject Timetable */}
        <GlassCard hover={false} delay={0.1} className="flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <BookOpen size={17} className="text-[var(--color-amber)]" />
              <h2 className="font-display font-semibold">Subject Timetable</h2>
            </div>
            <div className="glass rounded-xl p-1 flex gap-1 text-[11px]">
              <button
                onClick={() => setTimetableMode("sequence")}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  timetable.mode === "sequence" ? "bg-white/10 text-current font-medium" : "ink-muted"
                }`}
              >
                In Order
              </button>
              <button
                onClick={() => setTimetableMode("weekday")}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  timetable.mode === "weekday" ? "bg-white/10 text-current font-medium" : "ink-muted"
                }`}
              >
                By Weekday
              </button>
            </div>
          </div>

          {subjectOfDay && (
            <div className="rounded-xl p-4 bg-white/[0.04] border border-white/10 mb-4 flex items-center gap-3">
              <button onClick={() => toggleSubjectDoneToday(subjectOfDay.id)}>
                {subDone ? (
                  <CheckCircle2 size={20} className="text-emerald-400" />
                ) : (
                  <Circle size={20} className="ink-muted" />
                )}
              </button>
              <span className="text-2xl">{subjectOfDay.emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] uppercase tracking-wide ink-muted font-mono">Subject of the Day</div>
                <div className={`font-medium text-sm truncate ${subDone ? "line-through ink-muted" : ""}`}>
                  {subjectOfDay.name}
                </div>
                {subjectOfDay.topics && <div className="text-xs ink-muted truncate">{subjectOfDay.topics}</div>}
              </div>
              {timetable.mode === "sequence" && (
                <button
                  onClick={advanceSequenceNow}
                  title="Skip to next subject"
                  className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/10 transition-colors"
                >
                  <SkipForward size={15} />
                </button>
              )}
            </div>
          )}

          <div className="space-y-2 flex-1">
            {timetable.subjects.map((s, idx) => {
              const isActive = subjectOfDay?.id === s.id;
              return (
                <div
                  key={s.id}
                  className={`rounded-xl p-2.5 border transition-colors ${
                    isActive ? "bg-white/[0.06] border-[var(--color-amber)]/40" : "bg-white/[0.02] border-white/5"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[11px] ink-muted w-4">{idx + 1}</span>
                    <span className="text-lg">{s.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{s.name}</div>
                      {s.topics && <div className="text-[11px] ink-muted truncate">{s.topics}</div>}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => moveSubject(s.id, -1)}
                        disabled={idx === 0}
                        className="p-1 rounded hover:bg-white/10 disabled:opacity-25"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        onClick={() => moveSubject(s.id, 1)}
                        disabled={idx === timetable.subjects.length - 1}
                        className="p-1 rounded hover:bg-white/10 disabled:opacity-25"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button onClick={() => deleteSubject(s.id)} className="p-1 rounded ink-muted hover:text-red-400">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {timetable.mode === "weekday" && (
                    <div className="flex gap-1 mt-2 pl-6 flex-wrap">
                      {WEEKDAY_SHORT.map((label, dayNum) => {
                        const on = s.weekdays.includes(dayNum);
                        return (
                          <button
                            key={label}
                            onClick={() =>
                              updateSubject(s.id, {
                                weekdays: on ? s.weekdays.filter((d) => d !== dayNum) : [...s.weekdays, dayNum],
                              })
                            }
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono border transition-colors ${
                              on
                                ? "bg-[var(--color-amber)]/20 border-[var(--color-amber)]/50 text-[var(--color-amber)]"
                                : "border-white/10 ink-muted hover:bg-white/5"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </GlassCard>
      </div>

      {/* Modals */}
      <AddRoutineModal
        open={routineModal}
        onClose={() => setRoutineModal(false)}
        onSave={addRoutine}
      />
      <AddCourseModal
        open={courseModal}
        onClose={() => setCourseModal(false)}
        onSave={addCourse}
      />
      <AddSubjectModal
        open={subjectModal}
        onClose={() => setSubjectModal(false)}
        onSave={addSubject}
      />
    </div>
  );
}

function AddRoutineModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (r: {
    title: string;
    emoji: string;
    color: "cyan" | "violet" | "pink" | "amber";
    kind: RoutineKind;
    targetCount: number;
    unitLabel?: string;
    durationMinutes?: number;
    mandatory: boolean;
  }) => void;
}) {
  const [title, setTitle] = useState("");
  const [emoji, setEmoji] = useState("✨");
  const [kind, setKind] = useState<RoutineKind>("counter");
  const [targetCount, setTargetCount] = useState(1);
  const [unitLabel, setUnitLabel] = useState("times");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [color, setColor] = useState<"cyan" | "violet" | "pink" | "amber">("cyan");
  const [mandatory, setMandatory] = useState(true);

  function submit() {
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      emoji: emoji.trim() || "✨",
      color,
      kind,
      targetCount: kind === "counter" ? Math.max(1, targetCount) : 1,
      unitLabel: kind === "counter" ? unitLabel.trim() || "times" : undefined,
      durationMinutes: kind === "timed" ? Math.max(5, durationMinutes) : undefined,
      mandatory,
    });
    setTitle("");
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="New Daily Routine">
      <div className="space-y-3">
        <div className="flex gap-2">
          <input
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            className="w-14 text-center bg-white/[0.04] border border-white/10 rounded-xl px-2 py-2.5 text-lg outline-none"
          />
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. LeetCode 4 problems, Japanese 30m..."
            className="flex-1 bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as RoutineKind)}
            className="bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-xs outline-none"
          >
            <option value="counter">Counter (e.g. 4/day)</option>
            <option value="timed">Timed session (e.g. 30m)</option>
            <option value="check">Simple daily check</option>
          </select>
          <select
            value={color}
            onChange={(e) => setColor(e.target.value as "cyan" | "violet" | "pink" | "amber")}
            className="bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-xs outline-none"
          >
            <option value="violet">Violet</option>
            <option value="cyan">Cyan</option>
            <option value="pink">Pink</option>
            <option value="amber">Amber</option>
          </select>
        </div>

        {kind === "counter" && (
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={1}
              max={20}
              value={targetCount}
              onChange={(e) => setTargetCount(Number(e.target.value))}
              className="bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-xs outline-none"
              placeholder="Target count"
            />
            <input
              value={unitLabel}
              onChange={(e) => setUnitLabel(e.target.value)}
              className="bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-xs outline-none"
              placeholder="Unit (problems, pages)"
            />
          </div>
        )}

        {kind === "timed" && (
          <input
            type="number"
            min={5}
            max={240}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value))}
            className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-xs outline-none"
            placeholder="Duration in minutes"
          />
        )}

        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={mandatory}
            onChange={(e) => setMandatory(e.target.checked)}
            className="accent-violet-500"
          />
          Keep pinned in Desktop Reminder Widget until completed
        </label>

        <Button className="w-full" onClick={submit}>
          Add Routine
        </Button>
      </div>
    </Modal>
  );
}

function AddCourseModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (
    c: { title: string; platform: CoursePlatform; url?: string; notes?: string },
    pinToday: boolean
  ) => void;
}) {
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<CoursePlatform>("YouTube");
  const [url, setUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [pinToday, setPinToday] = useState(true);

  function submit() {
    if (!title.trim()) return;
    onSave({ title: title.trim(), platform, url: url.trim(), notes: notes.trim() }, pinToday);
    setTitle("");
    setUrl("");
    setNotes("");
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Course / Video of the Day">
      <div className="space-y-3">
        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Video or course lesson title"
          className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none"
        />
        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value as CoursePlatform)}
          className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-xs outline-none"
        >
          {COURSE_PLATFORMS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste link (optional — https://...)"
          className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-xs outline-none"
        />
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Quick note (optional — e.g. from WhatsApp study group)"
          className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-xs outline-none"
        />
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={pinToday}
            onChange={(e) => setPinToday(e.target.checked)}
            className="accent-cyan-400"
          />
          Set as today's Course of the Day
        </label>
        <Button className="w-full" onClick={submit}>
          Save Video
        </Button>
      </div>
    </Modal>
  );
}

function AddSubjectModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (s: {
    name: string;
    emoji: string;
    color: "cyan" | "violet" | "pink" | "amber";
    topics?: string;
    weekdays: number[];
  }) => void;
}) {
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("📘");
  const [topics, setTopics] = useState("");
  const [weekdays, setWeekdays] = useState<number[]>([1]);
  const [color, setColor] = useState<"cyan" | "violet" | "pink" | "amber">("amber");

  function submit() {
    if (!name.trim()) return;
    onSave({ name: name.trim(), emoji: emoji.trim() || "📘", color, topics: topics.trim(), weekdays });
    setName("");
    setTopics("");
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Add Subject to Timetable">
      <div className="space-y-3">
        <div className="flex gap-2">
          <input
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            className="w-14 text-center bg-white/[0.04] border border-white/10 rounded-xl px-2 py-2.5 text-lg outline-none"
          />
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Subject name (e.g. DBMS, Algorithms)"
            className="flex-1 bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none"
          />
        </div>
        <input
          value={topics}
          onChange={(e) => setTopics(e.target.value)}
          placeholder="Topics / focus area (optional)"
          className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-xs outline-none"
        />
        <div className="flex gap-1 flex-wrap">
          {WEEKDAY_SHORT.map((label, dayNum) => {
            const on = weekdays.includes(dayNum);
            return (
              <button
                key={label}
                type="button"
                onClick={() =>
                  setWeekdays((prev) => (on ? prev.filter((d) => d !== dayNum) : [...prev, dayNum]))
                }
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                  on
                    ? "bg-[var(--color-amber)]/20 border-[var(--color-amber)]/50 text-[var(--color-amber)]"
                    : "border-white/10 ink-muted"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <select
          value={color}
          onChange={(e) => setColor(e.target.value as "cyan" | "violet" | "pink" | "amber")}
          className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-xs outline-none"
        >
          <option value="amber">Amber</option>
          <option value="cyan">Cyan</option>
          <option value="violet">Violet</option>
          <option value="pink">Pink</option>
        </select>
        <Button className="w-full" onClick={submit}>
          Add Subject
        </Button>
      </div>
    </Modal>
  );
}
