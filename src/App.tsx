import React, { useState, useEffect, useRef } from "react";
import {
  Check,
  ArrowRight,
  AlertTriangle,
  Circle,
  ChevronDown,
  X,
  Calendar,
  Plus,
  Copy,
  Trash2,
  Briefcase,
  GitPullRequest,
  BookOpen,
  Star,
  Timer,
  Play,
  Square,
  RotateCcw,
  Sun,
  Moon,
  AlignLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types & Config ───────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  done: {
    label: "Done",
    Icon: Check,
    bg: "var(--color-status-done-bg)",
    color: "var(--color-status-done-text)",
    dot: "var(--color-status-done-dot)",
  },
  progress: {
    label: "In progress",
    Icon: ArrowRight,
    bg: "var(--color-status-progress-bg)",
    color: "var(--color-status-progress-text)",
    dot: "var(--color-status-progress-dot)",
  },
  blocked: {
    label: "Blocked",
    Icon: AlertTriangle,
    bg: "var(--color-status-blocked-bg)",
    color: "var(--color-status-blocked-text)",
    dot: "var(--color-status-blocked-dot)",
  },
  note: {
    label: "Note",
    Icon: Circle,
    bg: "var(--color-status-note-bg)",
    color: "var(--color-status-note-text)",
    dot: "var(--color-status-note-dot)",
  },
} as const;

type TypeKey = keyof typeof STATUS_CONFIG;

const CATEGORIES = [
  { key: "work" as const, label: "Work Assignments", Icon: Briefcase, color: "#3B82F6" },
  { key: "reviews" as const, label: "Reviews", Icon: GitPullRequest, color: "#F59E0B" },
  { key: "study" as const, label: "Study", Icon: BookOpen, color: "#10B981" },
  { key: "senior" as const, label: "Senior Work", Icon: Star, color: "#8B5CF6" },
] as const;

type CategoryKey = typeof CATEGORIES[number]["key"];

interface Entry {
  id: number;
  type: TypeKey;
  text: string;
  time: string;
  date: string;
  category: CategoryKey;
  details?: string;
}

// ─── Date helpers ─────────────────────────────────────────────────────────────

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function yesterdayStr() {
  const d = new Date(Date.now() - 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function dateLabel(s: string) {
  const t = todayStr(), y = yesterdayStr();
  if (s === t) return "Today";
  if (s === y) return "Yesterday";
  const [yr, mo, da] = s.split("-").map(Number);
  return new Date(yr, mo - 1, da).toLocaleDateString(undefined, {
    weekday: "short", month: "short", day: "numeric",
  });
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

function useLocalStorage<T>(key: string, init: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [val, setVal] = useState<T>(() => {
    try {
      const s = localStorage.getItem(key);
      return s ? (JSON.parse(s) as T) : init;
    } catch { return init; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch { }
  }, [key, val]);
  return [val, setVal];
}

// ─── Shared style tokens ──────────────────────────────────────────────────────

const FIELD =
  "h-8 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 text-[12px] text-[var(--color-foreground)] outline-none font-[inherit] focus:ring-1 focus:ring-[var(--color-border)]";

// ─── StatusPill ───────────────────────────────────────────────────────────────

function StatusPill({ type, onClick }: { type: TypeKey; onClick: () => void }) {
  const cfg = STATUS_CONFIG[type];
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium cursor-pointer border-none hover:opacity-80 transition-opacity shrink-0"
      style={{ background: cfg.bg, color: cfg.color, fontFamily: "inherit" }}
    >
      <cfg.Icon size={10} strokeWidth={2.5} />
      {cfg.label}
      <ChevronDown size={8} strokeWidth={2.5} />
    </button>
  );
}

// ─── StatusMenu ───────────────────────────────────────────────────────────────

function StatusMenu({ current, onChange, onClose }: {
  current: TypeKey;
  onChange: (t: TypeKey) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="absolute top-full mt-1 left-0 z-50 min-w-[148px] rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-1 shadow-xl"
    >
      {(Object.keys(STATUS_CONFIG) as TypeKey[]).map((k) => {
        const cfg = STATUS_CONFIG[k];
        return (
          <button
            key={k}
            onClick={() => onChange(k)}
            className={cn(
              "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] cursor-pointer border-none text-left transition-colors",
              current === k ? "bg-[var(--color-muted)]" : "bg-transparent hover:bg-[var(--color-muted)]"
            )}
            style={{ color: "var(--color-foreground)", fontFamily: "inherit" }}
          >
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: cfg.dot }}
            />
            {cfg.label}
          </button>
        );
      })}
    </div>
  );
}

// ─── DateBadge ────────────────────────────────────────────────────────────────

function DateBadge({ date, onChangeDate }: { date: string; onChangeDate: (d: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isYesterday = date === yesterdayStr();

  return (
    <div className="relative shrink-0">
      <button
        title="Change day"
        onClick={() => { inputRef.current?.showPicker?.(); inputRef.current?.click(); }}
        className={cn(
          "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium border-none cursor-pointer transition-colors whitespace-nowrap",
          isYesterday
            ? "bg-amber-50 text-amber-700"
            : "bg-[var(--color-muted)] text-[var(--color-muted-foreground)] hover:bg-[var(--color-border)]"
        )}
        style={{ fontFamily: "inherit" }}
      >
        <Calendar size={9} strokeWidth={2} />
        {dateLabel(date)}
      </button>
      <input
        ref={inputRef}
        type="date"
        defaultValue={date}
        max={todayStr()}
        onChange={(e) => { if (e.target.value) onChangeDate(e.target.value); }}
        className="absolute top-0 left-0 opacity-0 pointer-events-none w-px h-px"
      />
    </div>
  );
}

// ─── EntryRow ─────────────────────────────────────────────────────────────────

function EntryRow({ entry, onChangeType, onChangeDate, onRemove, onChangeDetails, isActive, onSetActive }: {
  entry: Entry;
  onChangeType: (t: TypeKey) => void;
  onChangeDate: (d: string) => void;
  onRemove: () => void;
  onChangeDetails: (details: string) => void;
  isActive: boolean;
  onSetActive: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(() => !!(entry.details?.trim()));
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function autoResize() {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }

  useEffect(() => {
    if (detailsOpen) setTimeout(autoResize, 0);
  }, [detailsOpen]);

  const hasDetails = !!(entry.details?.trim());

  return (
    <div
      className="entry-row group border-b border-[var(--color-border)] last:border-b-0 transition-colors"
      style={isActive
        ? { borderLeft: "3px solid #10B981", background: "linear-gradient(to right, #10B9810e 0%, transparent 70%)" }
        : { borderLeft: "3px solid transparent" }
      }
    >
      <div className="flex items-center gap-2.5 px-4 py-2.5">
        <button
          onClick={onSetActive}
          title={isActive ? "Unmark current task" : "Mark as current task"}
          className="shrink-0 border-none bg-transparent cursor-pointer p-0 flex items-center justify-center"
          style={{ width: 14, height: 14 }}
        >
          {isActive ? (
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-50" style={{ background: "#10B981" }} />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full" style={{ background: "#10B981" }} />
            </span>
          ) : (
            <span
              className="h-2.5 w-2.5 rounded-full border border-[#10B981] opacity-0 group-hover:opacity-30 hover:!opacity-60 transition-opacity"
            />
          )}
        </button>

        <div className="relative shrink-0">
          <StatusPill type={entry.type} onClick={() => setMenuOpen(!menuOpen)} />
          {menuOpen && (
            <StatusMenu
              current={entry.type}
              onChange={(t) => { onChangeType(t); setMenuOpen(false); }}
              onClose={() => setMenuOpen(false)}
            />
          )}
        </div>

        <span
          className="flex-1 text-[13px] leading-snug"
          style={{ color: "var(--color-foreground)" }}
        >
          {entry.text}
        </span>

        {isActive && (
          <span
            className="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase"
            style={{ background: "#10B98120", color: "#10B981", letterSpacing: "0.06em" }}
          >
            Now
          </span>
        )}

        <div className="flex items-center gap-2 shrink-0">
          <DateBadge date={entry.date} onChangeDate={onChangeDate} />
          <span
            className="text-[11px] tabular-nums w-10 text-right"
            style={{ color: "var(--color-muted-foreground)" }}
          >
            {entry.time}
          </span>
          <button
            onClick={() => setDetailsOpen(!detailsOpen)}
            className="flex items-center justify-center rounded-md p-1 border-none bg-transparent cursor-pointer transition-colors"
            style={{ color: hasDetails || detailsOpen ? "var(--color-foreground)" : "var(--color-muted-foreground)" }}
            title={detailsOpen ? "Hide details" : "Add details"}
          >
            <AlignLeft size={12} strokeWidth={1.5} />
          </button>
          <button
            className="rm-btn flex items-center justify-center rounded-md p-1 border-none bg-transparent cursor-pointer transition-colors"
            style={{ color: "var(--color-muted-foreground)" }}
            onClick={onRemove}
            title="Remove"
          >
            <X size={12} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {detailsOpen && (
        <div className="px-4 pb-3">
          <textarea
            ref={textareaRef}
            value={entry.details || ""}
            onChange={(e) => { onChangeDetails(e.target.value); autoResize(); }}
            placeholder="Add details, links, or notes…"
            rows={2}
            className="w-full resize-none rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)] px-2.5 py-2 text-[12px] text-[var(--color-foreground)] outline-none font-[inherit] focus:ring-1 focus:ring-[var(--color-border)] placeholder:text-[var(--color-muted-foreground)]"
            style={{ minHeight: 52, lineHeight: "1.5" }}
          />
        </div>
      )}
    </div>
  );
}

// ─── AddTaskRow ───────────────────────────────────────────────────────────────

function AddTaskRow({ catLabel, onAdd }: {
  catLabel: string;
  onAdd: (text: string, type: TypeKey, date: string, details: string) => void;
}) {
  const [text, setText] = useState("");
  const [type, setType] = useState<TypeKey>("done");
  const [addDate, setAddDate] = useState(todayStr);
  const [showCustomDate, setShowCustomDate] = useState(false);
  const [details, setDetails] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const today_ = todayStr(), yesterday_ = yesterdayStr();

  function autoResize() {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  }

  useEffect(() => {
    if (detailsOpen) setTimeout(autoResize, 0);
  }, [detailsOpen]);

  function add() {
    const t = text.trim();
    if (!t) return;
    onAdd(t, type, addDate, details);
    setText("");
    setDetails("");
    setDetailsOpen(false);
    inputRef.current?.focus();
  }

  return (
    <div
      className="border-t border-dashed border-[var(--color-border)]"
      style={{ background: "var(--color-muted)" }}
    >
      <div className="flex items-center gap-2 px-4 py-2.5">
        <Plus size={12} strokeWidth={2.5} className="shrink-0" style={{ color: "var(--color-muted-foreground)" }} />

        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") add(); }}
          placeholder={`Add task…`}
          className={cn(FIELD, "flex-1 min-w-0")}
          aria-label={`Add task to ${catLabel}`}
        />

        <select
          value={addDate === today_ ? "today" : addDate === yesterday_ ? "yesterday" : "custom"}
          onChange={(e) => {
            if (e.target.value === "today") { setAddDate(today_); setShowCustomDate(false); }
            else if (e.target.value === "yesterday") { setAddDate(yesterday_); setShowCustomDate(false); }
            else setShowCustomDate(true);
          }}
          className={cn(FIELD, "w-[104px] shrink-0 cursor-pointer")}
        >
          <option value="today">Today</option>
          <option value="yesterday">Yesterday</option>
          <option value="custom">Pick date…</option>
        </select>

        {showCustomDate && (
          <input
            type="date"
            value={addDate === today_ || addDate === yesterday_ ? today_ : addDate}
            max={today_}
            onChange={(e) => { if (e.target.value) setAddDate(e.target.value); }}
            className={cn(FIELD, "w-[130px] shrink-0 cursor-pointer")}
          />
        )}

        <select
          value={type}
          onChange={(e) => setType(e.target.value as TypeKey)}
          className={cn(FIELD, "w-[110px] shrink-0 cursor-pointer")}
        >
          <option value="done">Done</option>
          <option value="progress">In progress</option>
          <option value="blocked">Blocked</option>
          <option value="note">Note</option>
        </select>

        <button
          onClick={() => setDetailsOpen(!detailsOpen)}
          className="flex items-center justify-center h-8 w-8 rounded-lg border border-[var(--color-border)] cursor-pointer transition-colors shrink-0"
          style={{
            background: detailsOpen || details ? "var(--color-card)" : "transparent",
            color: detailsOpen || details ? "var(--color-foreground)" : "var(--color-muted-foreground)",
            borderColor: detailsOpen || details ? "var(--color-border)" : "transparent",
          }}
          title={detailsOpen ? "Hide details" : "Add details"}
        >
          <AlignLeft size={12} strokeWidth={1.5} />
        </button>

        <button
          onClick={add}
          className="h-8 rounded-lg px-3.5 text-[12px] font-medium cursor-pointer border border-[var(--color-border)] transition-colors shrink-0"
          style={{
            background: "var(--color-card)",
            color: "var(--color-foreground)",
            fontFamily: "inherit",
          }}
        >
          Add
        </button>
      </div>

      {detailsOpen && (
        <div className="px-4 pb-3">
          <textarea
            ref={textareaRef}
            value={details}
            onChange={(e) => { setDetails(e.target.value); autoResize(); }}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) add(); }}
            placeholder="Add details, links, or notes…"
            rows={2}
            className="w-full resize-none rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-2 text-[12px] text-[var(--color-foreground)] outline-none font-[inherit] focus:ring-1 focus:ring-[var(--color-border)] placeholder:text-[var(--color-muted-foreground)]"
            style={{ minHeight: 52, lineHeight: "1.5" }}
          />
        </div>
      )}
    </div>
  );
}

// ─── CategoryCard ─────────────────────────────────────────────────────────────

function CategoryCard({ cat, entries, onChangeType, onChangeDate, onRemove, onAdd, onChangeDetails, activeTaskId, onSetActive }: {
  cat: typeof CATEGORIES[number];
  entries: Entry[];
  onChangeType: (id: number, t: TypeKey) => void;
  onChangeDate: (id: number, d: string) => void;
  onRemove: (id: number) => void;
  onAdd: (text: string, type: TypeKey, date: string, details: string) => void;
  onChangeDetails: (id: number, details: string) => void;
  activeTaskId: number | null;
  onSetActive: (id: number | null) => void;
}) {
  return (
    <div
      className="overflow-hidden rounded-xl border border-[var(--color-border)]"
      style={{ background: "var(--color-card)" }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-2.5 px-4 py-2.5 border-b border-[var(--color-border)]"
      >
        <div
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
          style={{ background: cat.color + "18", color: cat.color }}
        >
          <cat.Icon size={13} strokeWidth={2} />
        </div>
        <span
          className="text-[13px] font-semibold tracking-tight"
          style={{ color: "var(--color-foreground)" }}
        >
          {cat.label}
        </span>
        <div className="flex-1" />
        {entries.length > 0 && (
          <span
            className="rounded-full px-2 py-0.5 text-[11px] font-medium"
            style={{
              background: "var(--color-muted)",
              color: "var(--color-muted-foreground)",
            }}
          >
            {entries.length}
          </span>
        )}
      </div>

      {/* Entries */}
      {entries.length === 0 ? (
        <div
          className="px-4 py-3 text-[13px] italic"
          style={{ color: "var(--color-muted-foreground)" }}
        >
          No tasks yet
        </div>
      ) : (
        <div>
          {entries.map((e) => (
            <EntryRow
              key={e.id}
              entry={e}
              onChangeType={(t) => onChangeType(e.id, t)}
              onChangeDate={(d) => onChangeDate(e.id, d)}
              onRemove={() => onRemove(e.id)}
              onChangeDetails={(details) => onChangeDetails(e.id, details)}
              isActive={activeTaskId === e.id}
              onSetActive={() => onSetActive(activeTaskId === e.id ? null : e.id)}
            />
          ))}
        </div>
      )}

      {/* Add task */}
      <AddTaskRow catLabel={cat.label} onAdd={onAdd} />
    </div>
  );
}

// ─── Standup text ─────────────────────────────────────────────────────────────

function buildStandupText(entries: Entry[]) {
  const fmt = (items: Entry[]) =>
    items.map((e) => "  - " + e.text + (e.details?.trim() ? "\n    " + e.details.trim() : "")).join("\n");
  let out = "";
  for (const cat of CATEGORIES) {
    const ces = entries.filter((e) => e.category === cat.key);
    if (!ces.length) continue;
    out += `── ${cat.label} ──\n\n`;
    const by: Record<TypeKey, Entry[]> = { done: [], progress: [], blocked: [], note: [] };
    ces.forEach((e) => by[e.type].push(e));
    if (by.done.length) out += `Done\n${fmt(by.done)}\n\n`;
    if (by.progress.length) out += `In progress\n${fmt(by.progress)}\n\n`;
    if (by.blocked.length) out += `Blockers\n${fmt(by.blocked)}\n\n`;
    if (by.note.length) out += `Notes\n${fmt(by.note)}\n\n`;
  }
  return out.trim();
}

// ─── Theme ────────────────────────────────────────────────────────────────────

type ThemePref = "light" | "dark" | "system";

function useTheme(): [ThemePref, () => void] {
  const systemDark = window.matchMedia("(prefers-color-scheme:dark)").matches;
  const [pref, setPrefRaw] = useLocalStorage<ThemePref>("standup_theme", "system");

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    if (pref !== "system") root.classList.add(pref);
  }, [pref]);

  // resolve to the actual active theme for icon/tooltip
  const resolved: ThemePref = pref === "system" ? (systemDark ? "dark" : "light") : pref;

  function toggle() {
    setPrefRaw(resolved === "dark" ? "light" : "dark");
  }

  return [resolved, toggle] as const;
}

// ─── Timer ────────────────────────────────────────────────────────────────────

interface TimerState {
  running: boolean;
  startedAt: number | null;
  accumulated: number; // ms banked before current session
}

const TIMER_INIT: TimerState = { running: false, startedAt: null, accumulated: 0 };

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function useTimer() {
  const [state, setState] = useLocalStorage<TimerState>("standup_timer_v1", TIMER_INIT);
  const [display, setDisplay] = useState(() =>
    state.running && state.startedAt !== null
      ? state.accumulated + (Date.now() - state.startedAt)
      : state.accumulated
  );

  useEffect(() => {
    if (!state.running || state.startedAt === null) {
      setDisplay(state.accumulated);
      return;
    }
    const tick = () =>
      setDisplay(state.accumulated + (Date.now() - state.startedAt!));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [state]);

  function start() {
    setState((prev) => ({ ...prev, running: true, startedAt: Date.now() }));
  }

  function stop() {
    setState((prev) => ({
      running: false,
      startedAt: null,
      accumulated: prev.accumulated + (prev.startedAt ? Date.now() - prev.startedAt : 0),
    }));
  }

  function reset() {
    setState(TIMER_INIT);
  }

  return { display, running: state.running, start, stop, reset };
}

function GlobalTimer() {
  const { display, running, start, stop, reset } = useTimer();

  return (
    <div
      className="flex items-center gap-3 rounded-xl border border-[var(--color-border)] px-4 py-3"
      style={{ background: "var(--color-card)", marginBottom: 12 }}
    >
      <Timer size={14} strokeWidth={2} style={{ color: "var(--color-muted-foreground)", flexShrink: 0 }} />

      <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-muted-foreground)", whiteSpace: "nowrap" }}>
        Time tracked
      </span>

      <span
        style={{
          flex: 1,
          fontFamily: "ui-monospace, monospace",
          fontSize: 22,
          fontWeight: 600,
          letterSpacing: "0.04em",
          textAlign: "right",
          color: running ? "#10B981" : "var(--color-foreground)",
          transition: "color 0.2s",
        }}
      >
        {formatTime(display)}
      </span>

      <div className="flex items-center gap-1.5" style={{ marginLeft: 12 }}>
        <button
          onClick={running ? stop : start}
          className="flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] px-3 h-8 text-[12px] font-medium cursor-pointer transition-colors hover:bg-[var(--color-muted)]"
          style={{
            background: running ? "#10B98118" : "var(--color-muted)",
            color: running ? "#10B981" : "var(--color-foreground)",
            fontFamily: "inherit",
          }}
        >
          {running
            ? <><Square size={10} strokeWidth={2.5} fill="currentColor" /> Stop</>
            : <><Play size={10} strokeWidth={2.5} fill="currentColor" /> Start</>
          }
        </button>

        {display > 0 && !running && (
          <button
            onClick={reset}
            title="Reset timer"
            className="flex items-center justify-center h-8 w-8 rounded-lg border border-[var(--color-border)] cursor-pointer transition-colors hover:bg-[var(--color-muted)]"
            style={{ background: "transparent", color: "var(--color-muted-foreground)" }}
          >
            <RotateCcw size={12} strokeWidth={2} />
          </button>
        )}
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function StandupTracker() {
  const [entries, setEntries] = useLocalStorage<Entry[]>("standup_app_v3", []);
  const [activeTaskId, setActiveTaskId] = useLocalStorage<number | null>("standup_active_task", null);
  const [toast, setToast] = useState<"copied" | null>(null);
  const [theme, toggleTheme] = useTheme();

  function addEntry(category: CategoryKey, text: string, type: TypeKey, date: string, details: string) {
    setEntries((prev) => [
      ...prev,
      {
        id: Date.now(), type, text,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        date, category,
        details: details.trim() || undefined,
      },
    ]);
  }

  function changeType(id: number, newType: TypeKey) {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, type: newType } : e)));
  }
  function changeDate(id: number, newDate: string) {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, date: newDate } : e)));
  }
  function changeDetails(id: number, details: string) {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, details } : e)));
  }
  function remove(id: number) {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    setActiveTaskId((prev) => (prev === id ? null : prev));
  }
  function copyStandup() {
    navigator.clipboard.writeText(buildStandupText(entries)).then(() => {
      setToast("copied");
      setTimeout(() => setToast(null), 2000);
    }).catch(() => {});
  }
  function clearAll() {
    if (confirm("Clear all entries?")) setEntries([]);
  }

  return (
    <div
      className="min-h-screen"
      style={{ background: "var(--color-background)", fontFamily: "var(--font-sans)" }}
    >
      <div style={{ maxWidth: 680, margin: "0 auto", padding: "48px 24px" }}>

        {/* ── Header ── */}
        <div style={{ marginBottom: 32, display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
          <div>
            <h1
              style={{
                fontSize: 20,
                fontWeight: 600,
                letterSpacing: "-0.3px",
                color: "var(--color-foreground)",
                marginBottom: 4,
              }}
            >
              Standup tracker
            </h1>
            <p style={{ fontSize: 13, color: "var(--color-muted-foreground)" }}>
              {new Date().toLocaleDateString(undefined, {
                weekday: "long", month: "long", day: "numeric",
              })}
            </p>
          </div>

          <button
            onClick={toggleTheme}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex items-center justify-center h-8 w-8 rounded-lg border border-[var(--color-border)] cursor-pointer transition-colors hover:bg-[var(--color-muted)]"
            style={{ background: "var(--color-card)", color: "var(--color-muted-foreground)" }}
          >
            {theme === "dark" ? <Sun size={14} strokeWidth={2} /> : <Moon size={14} strokeWidth={2} />}
          </button>
        </div>

        {/* ── Timer ── */}
        <GlobalTimer />

        {/* ── Category cards ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {CATEGORIES.map((cat) => (
            <CategoryCard
              key={cat.key}
              cat={cat}
              entries={entries.filter((e) => e.category === cat.key)}
              onChangeType={changeType}
              onChangeDate={changeDate}
              onRemove={remove}
              onAdd={(text, type, date, details) => addEntry(cat.key, text, type, date, details)}
              onChangeDetails={changeDetails}
              activeTaskId={activeTaskId}
              onSetActive={setActiveTaskId}
            />
          ))}
        </div>

        {/* ── Footer ── */}
        <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
          <button
            onClick={copyStandup}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--color-border)] h-9 px-4 text-[13px] font-medium cursor-pointer transition-colors hover:bg-[var(--color-muted)]"
            style={{
              background: "var(--color-card)",
              color: "var(--color-foreground)",
              fontFamily: "inherit",
            }}
          >
            <Copy size={13} strokeWidth={2} />
            Copy standup summary
          </button>
          <button
            onClick={clearAll}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[var(--color-border)] h-9 px-4 text-[13px] cursor-pointer transition-colors hover:bg-[var(--color-muted)]"
            style={{
              background: "transparent",
              color: "var(--color-muted-foreground)",
              fontFamily: "inherit",
            }}
          >
            <Trash2 size={13} strokeWidth={1.8} />
            Clear
          </button>
        </div>

        {toast === "copied" && (
          <p
            className="text-center text-[12px] font-medium mt-2"
            style={{ color: "var(--color-status-done-text)" }}
          >
            Copied to clipboard
          </p>
        )}
      </div>
    </div>
  );
}
