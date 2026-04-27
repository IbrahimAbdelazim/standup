import React, { useState, useEffect, useRef } from "react";

const TYPES = {
  done: {
    label: "Done",
    bg: "#E1F5EE",
    color: "#085041",
    dot: "#0F6E56",
    darkBg: "#085041",
    darkColor: "#9FE1CB",
    darkDot: "#5DCAA5",
  },
  progress: {
    label: "In progress",
    bg: "#E6F1FB",
    color: "#0C447C",
    dot: "#185FA5",
    darkBg: "#0C447C",
    darkColor: "#B5D4F4",
    darkDot: "#85B7EB",
  },
  blocked: {
    label: "Blocked",
    bg: "#FAEEDA",
    color: "#633806",
    dot: "#854F0B",
    darkBg: "#633806",
    darkColor: "#FAC775",
    darkDot: "#EF9F27",
  },
  note: {
    label: "Note",
    bg: "#F1EFE8",
    color: "#444441",
    dot: "#5F5E5A",
    darkBg: "#444441",
    darkColor: "#D3D1C7",
    darkDot: "#B4B2A9",
  },
};

const TYPE_KEYS = Object.keys(TYPES) as TypeKey[];

type TypeKey = keyof typeof TYPES;

const BORDER_ALPHA_LIGHT = "rgba(0,0,0,0.15)";
const BORDER_ALPHA_DARK = "rgba(255,255,255,0.15)";

function subtleBorder(dark: boolean) {
  return `0.5px solid ${dark ? BORDER_ALPHA_DARK : BORDER_ALPHA_LIGHT}`;
}

interface Entry {
  id: number;
  type: TypeKey;
  text: string;
  time: string;
  date: string; // "YYYY-MM-DD"
}

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function yesterdayStr(): string {
  const d = new Date(Date.now() - 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function dateLabel(dateStr: string): string {
  const t = todayStr();
  const y = yesterdayStr();
  if (dateStr === t) return "Today";
  if (dateStr === y) return "Yesterday";
  const [yr, mo, da] = dateStr.split("-").map(Number);
  return new Date(yr, mo - 1, da).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function groupByDate(entries: Entry[]): Record<string, Entry[]> {
  const map: Record<string, Entry[]> = {};
  for (const e of entries) {
    (map[e.date] ??= []).push(e);
  }
  return map;
}

const CheckIcon = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
  >
    <path d="M3 8.5l3.5 3.5 6.5-7" />
  </svg>
);
const ArrowIcon = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
  >
    <path d="M3 8h7m-2.5-3L10 8l-2.5 3" />
  </svg>
);
const AlertIcon = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
  >
    <path d="M8 4v5m0 2.5v.5" />
  </svg>
);
const DotIcon = () => (
  <svg width="12" height="12" viewBox="0 0 16 16">
    <circle cx="8" cy="8" r="2" fill="currentColor" />
  </svg>
);
const ChevronDown = () => (
  <svg
    width="10"
    height="10"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4 6l4 4 4-4" />
  </svg>
);
const XIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
  >
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);
const CalendarIcon = () => (
  <svg
    width="11"
    height="11"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
  >
    <rect x="2" y="3" width="12" height="11" rx="2" />
    <path d="M5 1v3M11 1v3M2 7h12" />
  </svg>
);

const STATUS_ICONS = {
  done: CheckIcon,
  progress: ArrowIcon,
  blocked: AlertIcon,
  note: DotIcon,
};

function useLocalStorage<T>(
  key: string,
  init: T,
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [val, setVal] = useState(() => {
    try {
      const s = localStorage.getItem(key);
      return s ? JSON.parse(s) : init;
    } catch {
      return init;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // ignore localStorage write errors
    }
  }, [key, val]);
  return [val, setVal];
}

function useDark() {
  const [dark, setDark] = useState(
    () => window.matchMedia("(prefers-color-scheme:dark)").matches,
  );
  useEffect(() => {
    const m = window.matchMedia("(prefers-color-scheme:dark)");
    const h = (e: MediaQueryListEvent) => setDark(e.matches);
    m.addEventListener("change", h);
    return () => m.removeEventListener("change", h);
  }, []);
  return dark;
}

function StatusPill({
  type,
  onClick,
  dark,
}: {
  type: TypeKey;
  onClick: () => void;
  dark: boolean;
}) {
  const m = TYPES[type];
  const Icon = STATUS_ICONS[type];
  return (
    <button
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        fontSize: 12,
        fontWeight: 500,
        padding: "4px 10px",
        borderRadius: 20,
        border: "none",
        cursor: "pointer",
        background: dark ? m.darkBg : m.bg,
        color: dark ? m.darkColor : m.color,
        fontFamily: "inherit",
      }}
    >
      <Icon /> {m.label} <ChevronDown />
    </button>
  );
}

function StatusMenu({
  current,
  onChange,
  onClose,
  dark,
}: {
  current: TypeKey;
  onChange: (t: TypeKey) => void;
  onClose: () => void;
  dark: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [onClose]);

  const menuBorder = subtleBorder(dark);
  return (
    <div
      ref={ref}
      style={{
        position: "absolute",
        top: "calc(100% + 4px)",
        left: 0,
        zIndex: 10,
        background: dark ? "#1a1a1a" : "#fff",
        border: menuBorder,
        borderRadius: 8,
        padding: 4,
        minWidth: 148,
      }}
    >
      {TYPE_KEYS.map((k) => {
        const t = TYPES[k];
        const activeBg = dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)";
        return (
          <button
            key={k}
            onClick={() => onChange(k)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "7px 10px",
              borderRadius: 6,
              fontSize: 13,
              color: dark ? "#ddd" : "#222",
              cursor: "pointer",
              border: "none",
              background: current === k ? activeBg : "transparent",
              width: "100%",
              textAlign: "left",
              fontFamily: "inherit",
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: dark ? t.darkDot : t.dot,
                flexShrink: 0,
              }}
            />
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

function DateBadge({
  date,
  onChangeDate,
  dark,
}: {
  date: string;
  onChangeDate: (d: string) => void;
  dark: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isToday = date === todayStr();
  const isYesterday = date === yesterdayStr();
  const accent = isToday
    ? dark
      ? "rgba(255,255,255,0.1)"
      : "rgba(0,0,0,0.07)"
    : isYesterday
      ? dark
        ? "#2a2010"
        : "#FEF3C7"
      : dark
        ? "rgba(255,255,255,0.06)"
        : "rgba(0,0,0,0.04)";
  const textColor = isYesterday
    ? dark
      ? "#FAC775"
      : "#92400E"
    : dark
      ? "rgba(255,255,255,0.45)"
      : "rgba(0,0,0,0.4)";

  return (
    <div style={{ position: "relative", flexShrink: 0 }}>
      <button
        title="Change day"
        onClick={() => {
          inputRef.current?.showPicker?.();
          inputRef.current?.click();
        }}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          fontSize: 11,
          fontWeight: 500,
          padding: "3px 7px",
          borderRadius: 6,
          border: "none",
          cursor: "pointer",
          background: accent,
          color: textColor,
          fontFamily: "inherit",
          whiteSpace: "nowrap",
        }}
      >
        <CalendarIcon />
        {dateLabel(date)}
      </button>
      <input
        ref={inputRef}
        type="date"
        defaultValue={date}
        max={todayStr()}
        onChange={(e) => {
          if (e.target.value) onChangeDate(e.target.value);
        }}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          opacity: 0,
          pointerEvents: "none",
          width: 1,
          height: 1,
        }}
      />
    </div>
  );
}

function EntryRow({
  entry,
  onChangeType,
  onChangeDate,
  onRemove,
  dark,
}: {
  entry: Entry;
  onChangeType: (t: TypeKey) => void;
  onChangeDate: (d: string) => void;
  onRemove: () => void;
  dark: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "11px 14px",
        borderBottom: `0.5px solid ${dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"}`,
      }}
      className="entry-row"
    >
      <div style={{ position: "relative" }}>
        <StatusPill
          type={entry.type}
          onClick={() => setMenuOpen(!menuOpen)}
          dark={dark}
        />
        {menuOpen && (
          <StatusMenu
            current={entry.type}
            onChange={(t) => {
              onChangeType(t);
              setMenuOpen(false);
            }}
            onClose={() => setMenuOpen(false)}
            dark={dark}
          />
        )}
      </div>
      <span
        style={{
          flex: 1,
          fontSize: 14,
          color: dark ? "#e0e0e0" : "#222",
          lineHeight: 1.5,
        }}
      >
        {entry.text}
      </span>
      <DateBadge date={entry.date} onChangeDate={onChangeDate} dark={dark} />
      <span
        style={{
          fontSize: 12,
          color: dark ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.3)",
          whiteSpace: "nowrap",
        }}
      >
        {entry.time}
      </span>
      <button
        className="rm-btn"
        onClick={onRemove}
        title="Remove"
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          padding: 2,
          color: dark ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.25)",
          display: "flex",
        }}
      >
        <XIcon />
      </button>
    </div>
  );
}

const TOAST_DURATION_MS = 2000;

function computeCounts(entries: Entry[]) {
  const counts: Record<TypeKey, number> = {
    done: 0,
    progress: 0,
    blocked: 0,
    note: 0,
  };
  entries.forEach((e) => {
    if (counts[e.type] !== undefined) {
      counts[e.type]++;
    }
  });
  return counts;
}

function buildStandupText(entries: Entry[]): string {
  const grouped = groupByDate(entries);
  const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));
  const fmt = (lines: string[]) => lines.map((t) => "  - " + t).join("\n");
  let out = "";
  for (const date of dates) {
    const s: Record<TypeKey, string[]> = {
      done: [],
      progress: [],
      blocked: [],
      note: [],
    };
    grouped[date].forEach((e) => s[e.type].push(e.text));
    out += `── ${dateLabel(date)} (${date}) ──\n\n`;
    if (s.done.length) out += `Done\n${fmt(s.done)}\n\n`;
    if (s.progress.length) out += `In progress\n${fmt(s.progress)}\n\n`;
    if (s.blocked.length) out += `Blockers\n${fmt(s.blocked)}\n\n`;
    if (s.note.length) out += `Notes\n${fmt(s.note)}\n\n`;
  }
  return out.trim();
}

export default function StandupTracker() {
  const dark = useDark();
  const [entries, setEntries] = useLocalStorage<Entry[]>("standup_app_v2", []);
  const [text, setText] = useState("");
  const [type, setType] = useState<TypeKey>("done");
  const [addDate, setAddDate] = useState(todayStr);
  const [showCustomDate, setShowCustomDate] = useState(false);
  const [toast, setToast] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const today_ = todayStr();
  const yesterday_ = yesterdayStr();
  const todayCounts = computeCounts(entries.filter((e) => e.date === today_));

  function add() {
    const t = text.trim();
    if (!t) {
      return;
    }
    setEntries([
      ...entries,
      {
        type,
        text: t,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        date: addDate,
        id: Date.now(),
      },
    ]);
    setText("");
    inputRef.current?.focus();
  }

  function changeType(id: number, newType: TypeKey) {
    setEntries(entries.map((e) => (e.id === id ? { ...e, type: newType } : e)));
  }

  function changeDate(id: number, newDate: string) {
    setEntries(entries.map((e) => (e.id === id ? { ...e, date: newDate } : e)));
  }

  function remove(id: number) {
    setEntries(entries.filter((e) => e.id !== id));
  }

  function copyStandup() {
    navigator.clipboard
      .writeText(buildStandupText(entries))
      .then(() => {
        setToast(true);
        setTimeout(() => setToast(false), TOAST_DURATION_MS);
      })
      .catch(() => {});
  }

  function clearAll() {
    if (confirm("Clear all entries?")) {
      setEntries([]);
    }
  }

  const bg = dark ? "#0d0d0d" : "#fafaf8";
  const cardBg = dark ? "#1a1a1a" : "#fff";
  const surfaceBg = dark ? "#141414" : "#f5f5f0";
  const border = dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
  const textPrimary = dark ? "#e8e8e8" : "#1a1a1a";
  const textSecondary = dark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)";
  const textTertiary = dark ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.3)";

  return (
    <div
      style={{
        minHeight: "100vh",
        background: bg,
        color: textPrimary,
        fontFamily: "'DM Sans', 'Segoe UI', system-ui, sans-serif",
        padding: "2.5rem 1rem",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; }
        .entry-row .rm-btn { opacity: 0; transition: opacity .15s; }
        .entry-row:hover .rm-btn { opacity: 1; }
        .entry-row:first-child { border-radius: 12px 12px 0 0; }
        .entry-row:last-child { border-bottom: none !important; border-radius: 0 0 12px 12px; }
        input::placeholder { color: ${textTertiary}; }
        input[type="date"]::-webkit-calendar-picker-indicator {
          filter: ${dark ? "invert(1) opacity(0.4)" : "opacity(0.4)"};
          cursor: pointer;
        }
      `}</style>

      <div style={{ maxWidth: 620, margin: "0 auto" }}>
        <div style={{ marginBottom: "2rem" }}>
          <h1 style={{ fontSize: 22, fontWeight: 500, marginBottom: 4 }}>
            Standup tracker
          </h1>
          <p style={{ fontSize: 14, color: textSecondary }}>
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3,1fr)",
            gap: 12,
            marginBottom: "1.5rem",
          }}
        >
          {(
            [
              ["Done", todayCounts.done],
              ["In progress", todayCounts.progress],
              ["Blockers", todayCounts.blocked],
            ] as [string, number][]
          ).map(([label, count]) => (
            <div
              key={label}
              style={{
                background: surfaceBg,
                borderRadius: 10,
                padding: "1rem",
                textAlign: "center",
              }}
            >
              <div
                style={{ fontSize: 13, color: textSecondary, marginBottom: 4 }}
              >
                {label}
              </div>
              <div style={{ fontSize: 24, fontWeight: 500 }}>{count}</div>
            </div>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            gap: 8,
            marginBottom: "1.5rem",
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                add();
              }
            }}
            placeholder="What did you work on?"
            style={{
              flex: 1,
              minWidth: 160,
              height: 38,
              padding: "0 12px",
              fontSize: 14,
              background: cardBg,
              color: textPrimary,
              border: `0.5px solid ${border}`,
              borderRadius: 8,
              outline: "none",
              fontFamily: "inherit",
            }}
          />
          <select
            value={
              addDate === today_
                ? "today"
                : addDate === yesterday_
                  ? "yesterday"
                  : "custom"
            }
            onChange={(e) => {
              if (e.target.value === "today") {
                setAddDate(today_);
                setShowCustomDate(false);
              } else if (e.target.value === "yesterday") {
                setAddDate(yesterday_);
                setShowCustomDate(false);
              } else {
                setShowCustomDate(true);
              }
            }}
            style={{
              height: 38,
              padding: "0 10px",
              fontSize: 13,
              background: cardBg,
              color: textPrimary,
              border: `0.5px solid ${border}`,
              borderRadius: 8,
              fontFamily: "inherit",
              cursor: "pointer",
            }}
          >
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="custom">Pick date…</option>
          </select>
          {showCustomDate && (
            <input
              type="date"
              value={
                addDate === today_ || addDate === yesterday_ ? today_ : addDate
              }
              max={today_}
              onChange={(e) => {
                if (e.target.value) setAddDate(e.target.value);
              }}
              style={{
                height: 38,
                padding: "0 10px",
                fontSize: 13,
                background: cardBg,
                color: textPrimary,
                border: `0.5px solid ${border}`,
                borderRadius: 8,
                fontFamily: "inherit",
                cursor: "pointer",
              }}
            />
          )}
          <select
            value={type}
            onChange={(e) => setType(e.target.value as TypeKey)}
            style={{
              height: 38,
              padding: "0 12px",
              fontSize: 13,
              background: cardBg,
              color: textPrimary,
              border: `0.5px solid ${border}`,
              borderRadius: 8,
              fontFamily: "inherit",
              cursor: "pointer",
            }}
          >
            <option value="done">Done</option>
            <option value="progress">In progress</option>
            <option value="blocked">Blocked</option>
            <option value="note">Note</option>
          </select>
          <button
            onClick={add}
            style={{
              height: 38,
              padding: "0 16px",
              fontSize: 14,
              background: "transparent",
              color: textPrimary,
              border: subtleBorder(dark),
              borderRadius: 8,
              cursor: "pointer",
              fontFamily: "inherit",
              fontWeight: 500,
            }}
          >
            Add
          </button>
        </div>

        {entries.length === 0 ? (
          <div
            style={{
              padding: "3rem 0",
              textAlign: "center",
              fontSize: 14,
              color: textTertiary,
            }}
          >
            No entries yet — log your first task above
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {Object.keys(groupByDate(entries))
              .sort((a, b) => b.localeCompare(a))
              .map((date) => {
                const group = groupByDate(entries)[date];
                return (
                  <div key={date}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        marginBottom: 8,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          letterSpacing: "0.03em",
                          color:
                            date === today_
                              ? dark
                                ? "#e8e8e8"
                                : "#1a1a1a"
                              : date === yesterday_
                                ? dark
                                  ? "#FAC775"
                                  : "#92400E"
                                : textSecondary,
                        }}
                      >
                        {dateLabel(date)}
                      </span>
                      <span style={{ fontSize: 11, color: textTertiary }}>
                        {date}
                      </span>
                      <div
                        style={{ flex: 1, height: "0.5px", background: border }}
                      />
                      <span style={{ fontSize: 11, color: textTertiary }}>
                        {group.length} {group.length === 1 ? "item" : "items"}
                      </span>
                    </div>
                    <div
                      style={{
                        background: cardBg,
                        border: `0.5px solid ${border}`,
                        borderRadius: 12,
                      }}
                    >
                      {group.map((e) => (
                        <EntryRow
                          key={e.id}
                          entry={e}
                          onChangeType={(t) => changeType(e.id, t)}
                          onChangeDate={(d) => changeDate(e.id, d)}
                          onRemove={() => remove(e.id)}
                          dark={dark}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginTop: "1.5rem" }}>
          <button
            onClick={copyStandup}
            style={{
              flex: 1,
              height: 38,
              fontSize: 14,
              background: "transparent",
              color: textPrimary,
              border: subtleBorder(dark),
              borderRadius: 8,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            Copy standup summary
          </button>
          <button
            onClick={clearAll}
            style={{
              height: 38,
              padding: "0 16px",
              fontSize: 14,
              background: "transparent",
              color: textSecondary,
              border: `0.5px solid ${border}`,
              borderRadius: 8,
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            Clear
          </button>
        </div>

        {toast && (
          <div
            style={{
              marginTop: 8,
              fontSize: 13,
              color: "#0F6E56",
              textAlign: "center",
            }}
          >
            Copied to clipboard
          </div>
        )}
      </div>
    </div>
  );
}
