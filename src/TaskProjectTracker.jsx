import { fetchClassroomTasks } from "./classroomSync";
import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  motion,
  AnimatePresence,
  MotionConfig,
  Reorder,
  useDragControls,
  useMotionValue,
  useTransform,
  animate,
} from "framer-motion";
import {
  Plus,
  Download,
  Upload,
  Trash2,
  Pencil,
  ChevronRight,
  Check,
  X,
  ListChecks,
  Search,
  GripVertical,
  Play,
  Pause,
  RotateCcw,
  Timer as TimerIcon,
  StickyNote,
  ArrowUpDown,
  Activity,
  Flame,
  Volume2,
  VolumeX,
  Command,
  Tag,
  CornerDownLeft,
  Cloud,
  CloudOff,
  KeyRound,
} from "lucide-react";
import { supabase } from "./supabase";

/* ------------------------------------------------------------------ */
/*  Konstanta                                                          */
/* ------------------------------------------------------------------ */

const STORAGE_KEY = "tpt.v1";
const FOCUS_KEY = "tpt.focus.v1";
const SCRATCH_KEY = "tpt.scratch.v1";
const SOUND_KEY = "tpt.sound.v1";
const WORKSPACE_KEY = "tpt.workspace.v1";
const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Space+Grotesk:wght@400;500;600;700&display=swap";

const FOCUS_MIN = 25;
const BREAK_MIN = 5;
const FOCUS_SEC = FOCUS_MIN * 60;
const BREAK_SEC = BREAK_MIN * 60;

const FILTERS = [
  { id: "all", label: "Semua" },
  { id: "kuliah", label: "Tugas Kuliah" },
  { id: "proyek", label: "Proyek Pribadi" },
];
const CATEGORY_LABEL = { kuliah: "Tugas Kuliah", proyek: "Proyek Pribadi" };

const PRIORITIES = {
  high: { label: "High", bars: 3, rank: 0 },
  med: { label: "Med", bars: 2, rank: 1 },
  low: { label: "Low", bars: 1, rank: 2 },
};

const TAG_PALETTE = {
  coding: { bg: "rgba(249,115,22,0.12)", border: "rgba(249,115,22,0.35)", text: "#FB923C" },
  kuliah: { bg: "rgba(56,189,248,0.12)", border: "rgba(56,189,248,0.35)", text: "#38BDF8" },
  urgent: { bg: "rgba(248,113,113,0.12)", border: "rgba(248,113,113,0.35)", text: "#F87171" },
  desain: { bg: "rgba(192,132,252,0.12)", border: "rgba(192,132,252,0.35)", text: "#C084FC" },
  default: { bg: "rgba(161,161,170,0.10)", border: "rgba(161,161,170,0.28)", text: "#D4D4D8" },
};

const C = {
  bg: "#0B0C0E",
  card: "#141619",
  border: "#272A30",
  borderHi: "#3F3F46",
  accent: "#F97316",
  text: "#E4E4E7",
  sub: "#A1A1AA",
  muted: "#71717A",
  red: "#F87171",
  yellow: "#FACC15",
  green: "#4ADE80",
};

const EASE = [0.22, 1, 0.36, 1];

const BTN =
  "inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-sm border border-[#272A30] bg-[#141619] text-[13px] text-[#D4D4D8] hover:border-[#F97316] hover:text-[#F97316] transition-colors disabled:opacity-40 disabled:pointer-events-none";
const BTN_PRIMARY =
  "inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-sm border border-[#F97316] bg-[#F97316] text-[13px] font-semibold text-[#0B0C0E] hover:bg-[#FB8A38] hover:border-[#FB8A38] transition-colors disabled:opacity-40 disabled:pointer-events-none";
const INPUT =
  "w-full h-9 px-2.5 rounded-sm border border-[#272A30] bg-[#0B0C0E] text-sm text-[#E4E4E7] placeholder:text-[#71717A] focus:border-[#F97316] outline-none transition-colors";

const PAGE = { hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.04 } } };
const ITEM = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.38, ease: EASE } },
};

const CSS = `
.tpt, .tpt button, .tpt input, .tpt textarea, .tpt select { font-family: 'Space Grotesk', system-ui, sans-serif; }
.tpt .fm, .tpt kbd { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; }
.tpt button:focus-visible { outline: 1px solid ${C.accent}; outline-offset: 2px; }
.tpt input[type="date"], .tpt select { color-scheme: dark; }
.tpt ::selection { background: ${C.accent}; color: ${C.bg}; }
.tpt ::placeholder { color: ${C.muted}; opacity: 1; }

.tpt .dots-base {
  background-image: radial-gradient(circle at 1px 1px, rgba(255,255,255,0.08) 1px, transparent 1.6px);
  background-size: 22px 22px;
  -webkit-mask-image: radial-gradient(ellipse 90% 75% at 50% 20%, #000 30%, transparent 100%);
  mask-image: radial-gradient(ellipse 90% 75% at 50% 20%, #000 30%, transparent 100%);
}
.tpt .dots-glow {
  background-image: radial-gradient(circle at 1px 1px, rgba(249,115,22,0.95) 1px, transparent 1.7px);
  background-size: 22px 22px;
  opacity: 0.6;
  -webkit-mask-image: radial-gradient(220px circle at var(--gx, -300px) var(--gy, -300px), #000, transparent 100%);
  mask-image: radial-gradient(220px circle at var(--gx, -300px) var(--gy, -300px), #000, transparent 100%);
}

.tpt .spot { --mx: 50%; --my: 50%; }
.tpt .spot-fill, .tpt .spot-edge {
  position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  opacity: 0; transition: opacity .25s ease;
}
.tpt .spot-fill {
  background: radial-gradient(240px circle at var(--mx) var(--my), rgba(249,115,22,0.08), transparent 70%);
}
.tpt .spot-edge {
  padding: 1px;
  background: radial-gradient(150px circle at var(--mx) var(--my), rgba(249,115,22,0.8), transparent 70%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
}
.tpt .spot:hover .spot-fill, .tpt .spot:hover .spot-edge { opacity: 1; }
`;

/* ------------------------------------------------------------------ */
/*  Helper tanggal, tag, audio & data                                  */
/* ------------------------------------------------------------------ */

const DAY = 864e5;
const today0 = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
const parseISO = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const toISO = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
const addDays = (n) => {
  const d = today0();
  d.setDate(d.getDate() + n);
  return toISO(d);
};
const daysLeft = (s) => Math.round((parseISO(s) - today0()) / DAY);
const fmtDate = (s) =>
  parseISO(s).toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
const fmtDateLong = (s) =>
  parseISO(s).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
const fmtClock = (sec) =>
  `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

const uid = () =>
  Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

function extractTags(rawText) {
  const tags = [];
  const cleanTitle = rawText
    .replace(/(^|\s)#([a-zA-Z0-9_-]{1,20})/g, (_, space, tag) => {
      const normalized = tag.toLowerCase();
      if (!tags.includes(normalized)) tags.push(normalized);
      return space;
    })
    .replace(/\s{2,}/g, " ")
    .trim();
  return { title: cleanTitle || rawText.trim(), tags: tags.slice(0, 4) };
}

const getTagStyle = (tag) => TAG_PALETTE[tag.toLowerCase()] || TAG_PALETTE.default;

const progressOf = (t) =>
  t.subtasks.length
    ? Math.round((t.subtasks.filter((s) => s.done).length / t.subtasks.length) * 100)
    : t.done
    ? 100
    : 0;
const isComplete = (t) => progressOf(t) === 100;

const withCompletion = (t) => {
  const c = isComplete(t);
  if (c && !t.completedAt) return { ...t, completedAt: Date.now() };
  if (!c && t.completedAt) return { ...t, completedAt: null };
  return t;
};

function urgency(task) {
  if (isComplete(task)) return { color: C.muted, label: "Selesai" };
  const d = daysLeft(task.deadline);
  if (d < 0) return { color: C.red, label: `Terlambat ${-d} hari` };
  if (d === 0) return { color: C.red, label: "Hari ini" };
  if (d === 1) return { color: C.red, label: "Besok" };
  if (d <= 3) return { color: C.yellow, label: `${d} hari lagi` };
  if (d <= 7) return { color: C.sub, label: `${d} hari lagi` };
  return { color: C.green, label: `${d} hari lagi` };
}

function seed() {
  return [];
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function sanitize(raw, seen) {
  if (!raw || typeof raw !== "object") return null;
  const title = String(raw.title ?? "").trim().slice(0, 160);
  if (!title) return null;
  let id = typeof raw.id === "string" && raw.id ? raw.id : uid();
  if (seen.has(id)) id = uid();
  seen.add(id);
  return withCompletion({
    id,
    title,
    category: raw.category === "proyek" ? "proyek" : "kuliah",
    priority: ["high", "med", "low"].includes(raw.priority) ? raw.priority : "med",
    deadline: DATE_RE.test(raw.deadline) ? raw.deadline : addDays(7),
    done: !!raw.done,
    createdAt: Number(raw.createdAt) || Date.now(),
    focusMin: Math.max(0, Number(raw.focusMin) || 0),
    completedAt: Number(raw.completedAt) || null,
    tags: Array.isArray(raw.tags)
      ? raw.tags.map((t) => String(t).trim().toLowerCase().slice(0, 20)).filter(Boolean)
      : [],
    subtasks: Array.isArray(raw.subtasks)
      ? raw.subtasks
          .map((s) => ({
            id: typeof s?.id === "string" && s.id ? s.id : uid(),
            text: String(s?.text ?? "").trim().slice(0, 160),
            done: !!s?.done,
          }))
          .filter((s) => s.text)
      : [],
  });
}

function sanitizeTaskList(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  return list.map((t) => sanitize(t, seen)).filter(Boolean);
}

function sanitizeFocus(raw) {
  const out = {};
  if (raw && typeof raw === "object") {
    Object.keys(raw).forEach((k) => {
      const v = Number(raw[k]);
      if (DATE_RE.test(k) && v > 0) out[k] = Math.round(v);
    });
  }
  return out;
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return sanitizeTaskList(parsed);
    }
  } catch (e) {
    /* abaikan */
  }
  return seed();
}

function loadFocus() {
  try {
    const raw = localStorage.getItem(FOCUS_KEY);
    if (raw) return sanitizeFocus(JSON.parse(raw));
  } catch (e) {
    /* abaikan */
  }
  return {};
}

function playSfx(type, enabled) {
  if (!enabled) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;

    const tone = (freq, start, dur, gainVal = 0.12, wave = "sine") => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = wave;
      o.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(gainVal, start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(start);
      o.stop(start + dur + 0.03);
    };

    if (type === "tick") {
      tone(640, now, 0.09, 0.08, "triangle");
    } else if (type === "complete") {
      tone(523.25, now, 0.18, 0.11, "sine");
      tone(659.25, now + 0.07, 0.22, 0.11, "sine");
      tone(783.99, now + 0.14, 0.34, 0.13, "sine");
    } else if (type === "bell") {
      tone(880, now, 0.65, 0.16, "sine");
      tone(1318.5, now + 0.08, 0.7, 0.08, "sine");
    }
    setTimeout(() => ctx.close(), 1000);
  } catch (e) {
    /* abaikan */
  }
}

/* ------------------------------------------------------------------ */
/*  Komponen visual & UI Dasar                                         */
/* ------------------------------------------------------------------ */

function ScrambleText({ text, className = "" }) {
  const [display, setDisplay] = useState(text);
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*";
  const timerRef = useRef(null);

  const trigger = useCallback(() => {
    let step = 0;
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      step += 1;
      setDisplay(
        text
          .split("")
          .map((ch, i) => {
            if (ch === " " || ch === "&") return ch;
            if (i < step / 2) return text[i];
            return chars[Math.floor(Math.random() * chars.length)];
          })
          .join("")
      );
      if (step >= text.length * 2) {
        clearInterval(timerRef.current);
        setDisplay(text);
      }
    }, 24);
  }, [text]);

  useEffect(() => {
    trigger();
    return () => clearInterval(timerRef.current);
  }, [trigger]);

  return (
    <span onMouseEnter={trigger} className={`cursor-default ${className}`}>
      {display}
    </span>
  );
}

function RollingDigit({ char }) {
  return (
    <span className="relative inline-block h-[1em] w-[0.62em] overflow-hidden align-top text-center">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={char}
          initial={{ y: "65%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-65%", opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="absolute inset-0 flex items-center justify-center"
        >
          {char}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function SpotCard({ className = "", style, children }) {
  const ref = useRef(null);
  const onMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  return (
    <div ref={ref} onMouseMove={onMove} style={style} className={`spot relative ${className}`}>
      <span aria-hidden="true" className="spot-fill" />
      <span aria-hidden="true" className="spot-edge" />
      {children}
    </div>
  );
}

function AnimatedNumber({ value }) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => String(Math.round(v)));
  useEffect(() => {
    const controls = animate(mv, value, { duration: 0.85, ease: EASE });
    return () => controls.stop();
  }, [value, mv]);
  return <motion.span>{text}</motion.span>;
}

function Checkbox({ checked, onChange, label, size = 18 }) {
  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      whileTap={{ scale: 0.8 }}
      style={{ width: size, height: size }}
      className={`relative shrink-0 flex items-center justify-center rounded-sm border transition-colors ${
        checked
          ? "bg-[#F97316] border-[#F97316]"
          : "border-[#3F3F46] hover:border-[#F97316] bg-transparent"
      }`}
    >
      <AnimatePresence initial={false}>
        {checked && (
          <motion.span
            key="ring"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-sm border border-[#F97316]"
            initial={{ scale: 1, opacity: 0.9 }}
            animate={{ scale: 2.2, opacity: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
          />
        )}
        {checked && (
          <motion.span
            key="tick"
            className="flex"
            initial={{ scale: 0, rotate: -35 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0 }}
            transition={{ type: "spring", stiffness: 520, damping: 16 }}
          >
            <Check size={size - 6} strokeWidth={3} color={C.bg} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

function PriorityBars({ level }) {
  const norm = level?.toLowerCase();
  const p =
    PRIORITIES[norm] ||
    PRIORITIES[norm === "medium" ? "med" : "medium"] ||
    Object.values(PRIORITIES)[0] ||
    { label: level || "Normal", bars: 1 };

  return (
    <span
      title={`Prioritas ${p.label}`}
      className="inline-flex items-end gap-[2px] h-3.5 w-3.5 shrink-0"
      aria-hidden="true"
    >
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className="w-[3px] rounded-[1px]"
          style={{
            height: `${i * 33.3}%`,
            background: i <= p.bars ? (norm === "high" ? C.accent : C.sub) : C.border,
          }}
        />
      ))}
    </span>
  );
}

function Progress({ value }) {
  const done = value === 100;
  return (
    <div className="flex items-center gap-2 w-[132px] shrink-0">
      <div
        className="relative h-1.5 flex-1 rounded-sm overflow-hidden bg-[#272A30]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
      >
        <motion.div
          className="absolute inset-y-0 left-0"
          style={{ background: done ? C.green : C.accent }}
          initial={false}
          animate={{ width: `${value}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
        />
      </div>
      <span className="fm text-xs w-9 text-right" style={{ color: done ? C.green : C.text }}>
        {value}%
      </span>
    </div>
  );
}

function Kbd({ children }) {
  return (
    <kbd className="fm inline-flex items-center justify-center h-[18px] min-w-[18px] px-1 rounded-sm border border-[#3F3F46] text-[10px] text-[#A1A1AA]">
      {children}
    </kbd>
  );
}

function Segmented({ value, onChange, options, label, h = "h-9" }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1.5">
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.id)}
            className={`flex-1 ${h} rounded-sm border text-[13px] transition-colors ${
              on
                ? "border-[#F97316] bg-[#F97316]/10 text-[#F97316]"
                : "border-[#272A30] text-[#A1A1AA] hover:border-[#3F3F46]"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function WidgetHead({ icon: Icon, title, right }) {
  return (
    <div className="flex items-center justify-between h-10 px-3 border-b border-[#272A30]">
      <span className="fd flex items-center gap-2 text-[13px] font-medium">
        <Icon size={14} color={C.accent} />
        {title}
      </span>
      {right}
    </div>
  );
}

function Celebration() {
  const parts = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2 + Math.random() * 0.4;
        const d = 38 + Math.random() * 44;
        return {
          x: Math.cos(a) * d,
          y: Math.sin(a) * d,
          s: 3 + Math.random() * 3.5,
          r: (Math.random() - 0.5) * 200,
        };
      }),
    []
  );
  return (
    <>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-sm"
        initial={{ boxShadow: "0 0 0 0 rgba(249,115,22,0)" }}
        animate={{
          boxShadow: [
            "0 0 0 0 rgba(249,115,22,0)",
            "0 0 0 2px rgba(249,115,22,0.95), 0 0 32px 4px rgba(249,115,22,0.35)",
            "0 0 0 0 rgba(249,115,22,0)",
          ],
        }}
        transition={{ duration: 1.2, ease: "easeOut" }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute left-[45px] top-[22px]">
        {parts.map((p, i) => (
          <motion.span
            key={i}
            className="absolute rounded-[1px] bg-[#F97316]"
            style={{ width: p.s, height: p.s, left: -p.s / 2, top: -p.s / 2 }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: 0 }}
            animate={{ x: p.x, y: p.y, opacity: 0, scale: 0.3, rotate: p.r }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          />
        ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Panel sub-task                                                     */
/* ------------------------------------------------------------------ */

function SubtaskPanel({ task, focusToken, onAdd, onToggle, onRemove, onEdit, onDelete }) {
  const [text, setText] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (focusToken) inputRef.current?.focus();
  }, [focusToken]);

  const submit = () => {
    const v = text.trim();
    if (!v) return;
    onAdd(task.id, v);
    setText("");
    inputRef.current?.focus();
  };

  return (
    <motion.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.24, ease: EASE }}
      className="overflow-hidden"
    >
      <div className="border-t border-[#272A30] bg-[#0B0C0E] px-3 py-3">
        {task.subtasks.length === 0 && (
          <p className="text-[13px] text-[#71717A] mb-2">
            Belum ada sub-task. Ketik di bawah lalu tekan Enter, progres terhitung otomatis.
          </p>
        )}

        <ul className="flex flex-col">
          <AnimatePresence initial={false}>
            {task.subtasks.map((s) => (
              <motion.li
                key={s.id}
                layout="position"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12, transition: { duration: 0.14 } }}
                transition={{ type: "spring", stiffness: 420, damping: 30 }}
                className="flex items-center gap-2.5 py-1.5"
              >
                <Checkbox
                  size={16}
                  checked={s.done}
                  onChange={() => onToggle(task.id, s.id)}
                  label={`Tandai sub-task ${s.text}`}
                />
                <span
                  className="flex-1 min-w-0 text-[13px] break-words transition-colors"
                  style={{
                    color: s.done ? C.muted : C.text,
                    textDecoration: s.done ? "line-through" : "none",
                  }}
                >
                  {s.text}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(task.id, s.id)}
                  aria-label={`Hapus sub-task ${s.text}`}
                  className="text-[#71717A] opacity-60 hover:opacity-100 hover:text-[#F87171] transition-colors"
                >
                  <X size={14} />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        <div className="mt-2 flex items-center gap-2">
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                submit();
              }
              if (e.key === "Escape") e.currentTarget.blur();
            }}
            placeholder="Tambah sub-task, tekan Enter"
            aria-label="Tambah sub-task"
            className={INPUT + " h-8 text-[13px]"}
          />
          <button type="button" onClick={submit} className={BTN} aria-label="Tambah sub-task">
            <Plus size={14} />
          </button>
        </div>

        <div className="mt-3 pt-3 border-t border-[#272A30] flex flex-wrap items-center justify-between gap-3">
          <span className="fm text-[11px] text-[#71717A]">{fmtDateLong(task.deadline)}</span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => onEdit(task)} className={BTN}>
              <Pencil size={13} /> Ubah
            </button>
            <button
              type="button"
              onClick={() => onDelete(task)}
              className={BTN + " hover:!border-[#F87171] hover:!text-[#F87171]"}
            >
              <Trash2 size={13} /> Hapus
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Kartu tugas                                                        */
/* ------------------------------------------------------------------ */

function TaskRow({
  task,
  index,
  open,
  focusToken,
  onToggleOpen,
  onAddSub,
  onSelectTag,
  activeTag,
  handlers,
  timer,
  onPlay,
}) {
  const controls = useDragControls();
  const [dragging, setDragging] = useState(false);
  const [celebrate, setCelebrate] = useState(0);

  const pct = progressOf(task);
  const complete = pct === 100;
  const u = urgency(task);
  const doneCount = task.subtasks.filter((s) => s.done).length;
  const active = !!timer;
  const running = active && timer.running;

  const prev = useRef(pct);
  useEffect(() => {
    if (prev.current < 100 && pct === 100) setCelebrate((n) => n + 1);
    prev.current = pct;
  }, [pct]);

  const highlight = dragging || active;

  return (
    <Reorder.Item
      value={task}
      dragListener={false}
      dragControls={controls}
      onDragStart={() => setDragging(true)}
      onDragEnd={() => setDragging(false)}
      whileDrag={{ scale: 1.012 }}
      initial={{ opacity: 0, y: 12 }}
      animate={{
        opacity: 1,
        y: 0,
        transition: { delay: Math.min(index, 8) * 0.04, duration: 0.3, ease: EASE },
      }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.14 } }}
      className="relative list-none"
    >
      <SpotCard
        className={`rounded-sm border bg-[#141619] overflow-hidden transition-colors ${
          highlight ? "" : "hover:border-[#3F3F46]"
        }`}
        style={highlight ? { borderColor: C.accent } : undefined}
      >
        <span
          aria-hidden="true"
          className="absolute left-0 inset-y-0 w-[2px] transition-colors"
          style={{ background: highlight ? C.accent : u.color }}
        />

        <div className="relative flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5 pl-3 pr-3">
          <button
            type="button"
            aria-label="Seret untuk mengubah urutan"
            title="Seret untuk mengubah urutan"
            onPointerDown={(e) => controls.start(e)}
            style={{ touchAction: "none" }}
            className="-ml-1 shrink-0 cursor-grab active:cursor-grabbing text-[#71717A] hover:text-[#E4E4E7] transition-colors"
          >
            <GripVertical size={14} />
          </button>

          <Checkbox
            checked={complete}
            onChange={() => handlers.toggleTask(task)}
            label={complete ? `Tandai ${task.title} belum selesai` : `Tandai ${task.title} selesai`}
          />
          <PriorityBars level={task.priority} />

          <div className="flex-1 min-w-[170px]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleOpen(task.id)}
                aria-expanded={open}
                className="fd text-left text-[15px] font-medium leading-snug break-words transition-colors"
                style={{
                  color: complete ? C.muted : C.text,
                  textDecoration: complete ? "line-through" : "none",
                }}
              >
                {task.title}
              </button>

              {task.tags?.map((tg) => {
                const st = getTagStyle(tg);
                const selected = activeTag === tg;
                return (
                  <button
                    key={tg}
                    type="button"
                    onClick={() => onSelectTag(selected ? "" : tg)}
                    style={{
                      background: st.bg,
                      borderColor: selected ? C.accent : st.border,
                      color: st.text,
                    }}
                    className="fm inline-flex items-center h-[18px] px-1.5 rounded-sm border text-[10px] tracking-wide hover:brightness-125 transition"
                  >
                    #{tg}
                  </button>
                );
              })}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#71717A]">
              <span>{CATEGORY_LABEL[task.category] || task.category}</span>
              <span>Prioritas {PRIORITIES[task.priority?.toLowerCase()]?.label || task.priority}</span>
              {task.subtasks.length > 0 && (
                <span className="inline-flex items-center gap-1">
                  <ListChecks size={12} />
                  <span className="fm">
                    {doneCount}/{task.subtasks.length}
                  </span>
                </span>
              )}
              {task.focusMin > 0 && (
                <span className="inline-flex items-center gap-1" title="Total waktu fokus">
                  <TimerIcon size={12} />
                  <span className="fm">{task.focusMin}m</span>
                </span>
              )}
              <button
                type="button"
                onClick={() => onAddSub(task.id)}
                className="inline-flex items-center gap-1 text-[#A1A1AA] hover:text-[#F97316] transition-colors"
              >
                <Plus size={12} /> Sub-task
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onPlay(task)}
            aria-label={running ? `Jeda fokus pada ${task.title}` : `Mulai fokus pada ${task.title}`}
            title={running ? "Jeda timer" : "Mulai fokus 25 menit"}
            className={`relative flex h-7 items-center gap-1.5 rounded-sm border px-2 text-xs transition-colors ${
              active
                ? "border-[#F97316] text-[#F97316]"
                : "border-[#272A30] text-[#A1A1AA] hover:border-[#F97316] hover:text-[#F97316]"
            }`}
          >
            {running && timer.mode === "focus" && (
              <motion.span
                aria-hidden="true"
                className="absolute -top-1 -right-1 h-2 w-2 rounded-[1px] bg-[#F97316]"
                animate={{ opacity: [1, 0.25, 1] }}
                transition={{ duration: 1.2, repeat: Infinity }}
              />
            )}
            {running ? <Pause size={12} /> : <Play size={12} />}
            {active && <span className="fm">{fmtClock(timer.remaining)}</span>}
          </button>

          <div className="w-[114px] shrink-0 text-right leading-tight">
            <div className="fm text-xs text-[#E4E4E7]" title={fmtDateLong(task.deadline)}>
              {fmtDate(task.deadline)}
            </div>
            <div className="fm text-[11px] mt-0.5" style={{ color: u.color }}>
              {u.label}
            </div>
          </div>

          <Progress value={pct} />

          <button
            type="button"
            onClick={() => onToggleOpen(task.id)}
            aria-label={open ? "Tutup detail" : "Buka detail"}
            className="text-[#71717A] hover:text-[#E4E4E7] transition-colors"
          >
            <motion.span
              animate={{ rotate: open ? 90 : 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 26 }}
              className="block"
            >
              <ChevronRight size={16} />
            </motion.span>
          </button>
        </div>

        <AnimatePresence initial={false}>
          {open && <SubtaskPanel task={task} focusToken={focusToken} {...handlers} />}
        </AnimatePresence>
      </SpotCard>

      {celebrate > 0 && <Celebration key={celebrate} />}
    </Reorder.Item>
  );
}

/* ------------------------------------------------------------------ */
/*  Modal Form & Modal Workspace Sync                                  */
/* ------------------------------------------------------------------ */

function TaskModal({ initial, onClose, onSave }) {
  const editing = !!initial;
  const [title, setTitle] = useState(initial?.title ?? "");
  const [category, setCategory] = useState(initial?.category ?? "kuliah");
  const [priority, setPriority] = useState(initial?.priority ?? "med");
  const [deadline, setDeadline] = useState(initial?.deadline ?? addDays(7));
  const [tagInput, setTagInput] = useState((initial?.tags ?? []).join(", "));
  const [subText, setSubText] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = (e) => {
    e.preventDefault();
    if (!title.trim()) return setError("Judul tugas wajib diisi.");
    if (!DATE_RE.test(deadline)) return setError("Pilih tanggal deadline.");

    const parsedFromTitle = extractTags(title);
    const manualTags = tagInput
      .split(",")
      .map((t) => t.replace(/^#/, "").trim().toLowerCase().slice(0, 20))
      .filter(Boolean);
    const mergedTags = Array.from(new Set([...parsedFromTitle.tags, ...manualTags])).slice(0, 4);

    const subtasks = subText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((text) => ({ id: uid(), text: text.slice(0, 160), done: false }));

    onSave({
      title: parsedFromTitle.title.slice(0, 160),
      category,
      priority,
      deadline,
      tags: mergedTags,
      subtasks,
    });
  };

  const labelCls = "block text-xs text-[#A1A1AA] mb-1.5";

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh] bg-black/75"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-label={editing ? "Ubah tugas" : "Tugas baru"}
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
        className="w-full max-w-[460px] rounded-sm border border-[#272A30] bg-[#141619]"
      >
        <div className="flex items-center justify-between px-4 h-11 border-b border-[#272A30]">
          <h2 className="fd text-sm font-semibold">{editing ? "Ubah tugas" : "Tugas baru"}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="text-[#71717A] hover:text-[#E4E4E7] transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-4 flex flex-col gap-3.5">
          <div>
            <label htmlFor="f-title" className={labelCls}>
              Judul (bisa sisipkan #tag langsung)
            </label>
            <input
              id="f-title"
              autoFocus
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError("");
              }}
              placeholder="Contoh: Laporan akhir praktikum #kuliah #urgent"
              className={INPUT}
              maxLength={160}
            />
          </div>

          <div>
            <span className={labelCls}>Kategori</span>
            <Segmented
              label="Kategori"
              value={category}
              onChange={setCategory}
              options={[
                { id: "kuliah", label: "Tugas Kuliah" },
                { id: "proyek", label: "Proyek Pribadi" },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className={labelCls}>Prioritas</span>
              <Segmented
                label="Prioritas"
                value={priority}
                onChange={setPriority}
                options={[
                  { id: "high", label: "High" },
                  { id: "med", label: "Med" },
                  { id: "low", label: "Low" },
                ]}
              />
            </div>
            <div>
              <label htmlFor="f-deadline" className={labelCls}>
                Deadline
              </label>
              <input
                id="f-deadline"
                type="date"
                value={deadline}
                onChange={(e) => {
                  setDeadline(e.target.value);
                  setError("");
                }}
                className={INPUT + " fm text-[13px]"}
              />
            </div>
          </div>

          <div>
            <label htmlFor="f-tags" className={labelCls}>
              Tag label (pisahkan dengan koma)
            </label>
            <input
              id="f-tags"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="coding, kuliah, desain"
              className={INPUT + " fm text-[13px]"}
            />
          </div>

          {!editing && (
            <div>
              <label htmlFor="f-subs" className={labelCls}>
                Sub-task, satu per baris (opsional)
              </label>
              <textarea
                id="f-subs"
                value={subText}
                onChange={(e) => setSubText(e.target.value)}
                rows={3}
                placeholder={"Kumpulkan data\nBuat visualisasi\nTulis kesimpulan"}
                className="w-full px-2.5 py-2 rounded-sm border border-[#272A30] bg-[#0B0C0E] text-sm text-[#E4E4E7] placeholder:text-[#71717A] focus:border-[#F97316] outline-none resize-none transition-colors"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-[13px] text-[#F87171]">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-4 h-14 border-t border-[#272A30]">
          <button type="button" onClick={onClose} className={BTN}>
            Batal
          </button>
          <button type="submit" className={BTN_PRIMARY}>
            Simpan
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}

function WorkspaceModal({ currentId, onClose, onApply }) {
  const [val, setVal] = useState(currentId);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = (e) => {
    e.preventDefault();
    const cleaned = val.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (!cleaned) return;
    onApply(cleaned);
    onClose();
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[15vh] bg-black/75"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 14, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98 }}
        className="w-full max-w-[400px] rounded-sm border border-[#272A30] bg-[#141619]"
      >
        <div className="flex items-center justify-between px-4 h-11 border-b border-[#272A30]">
          <h2 className="fd text-sm font-semibold">Cloud Sync Workspace</h2>
          <button type="button" onClick={onClose} className="text-[#71717A] hover:text-[#E4E4E7]">
            <X size={16} />
          </button>
        </div>
        <div className="p-4 flex flex-col gap-3">
          <p className="text-xs leading-relaxed text-[#A1A1AA]">
            Masukkan kode unik yang sama di PC dan HP agar seluruh daftar tugas otomatis tersinkronisasi lewat Supabase.
          </p>
          <div>
            <label htmlFor="ws-id" className="block text-xs text-[#A1A1AA] mb-1.5">
              Workspace Key (huruf/angka tanpa spasi)
            </label>
            <input
              id="ws-id"
              autoFocus
              value={val}
              onChange={(e) => setVal(e.target.value)}
              placeholder="misal: umar-workspace-2026"
              className={INPUT + " fm"}
              maxLength={40}
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 px-4 h-13 border-t border-[#272A30]">
          <button type="button" onClick={onClose} className={BTN}>
            Batal
          </button>
          <button type="submit" className={BTN_PRIMARY}>
            Hubungkan
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Command Palette (Ctrl + K)                                         */
/* ------------------------------------------------------------------ */

function CommandPalette({ tasks, onClose, onNewTask, onPlayTask, onFilter, onSort, onExport }) {
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);

  const items = useMemo(() => {
    const query = q.trim().toLowerCase();
    const actions = [
      { id: "act-new", group: "Aksi Cepat", label: "Buat Tugas Baru", hint: "N", run: onNewTask },
      { id: "act-sort", group: "Aksi Cepat", label: "Urutkan Deadline Terdekat", run: onSort },
      { id: "act-all", group: "Filter", label: "Tampilkan Semua Tugas", run: () => onFilter("all") },
      { id: "act-kuliah", group: "Filter", label: "Filter: Tugas Kuliah", run: () => onFilter("kuliah") },
      { id: "act-proyek", group: "Filter", label: "Filter: Proyek Pribadi", run: () => onFilter("proyek") },
      { id: "act-exp", group: "Data", label: "Export Backup JSON", run: onExport },
    ];
    const taskItems = tasks
      .filter((t) => !isComplete(t))
      .map((t) => ({
        id: `task-${t.id}`,
        group: "Mulai Fokus Pada Tugas",
        label: t.title,
        hint: fmtDate(t.deadline),
        run: () => onPlayTask(t),
      }));

    const combined = [...actions, ...taskItems];
    if (!query) return combined.slice(0, 9);
    return combined.filter(
      (it) => it.label.toLowerCase().includes(query) || it.group.toLowerCase().includes(query)
    );
  }, [q, tasks, onNewTask, onPlayTask, onFilter, onSort, onExport]);

  useEffect(() => setIdx(0), [q]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setIdx((i) => (items.length ? (i + 1) % items.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setIdx((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === "Enter" && items[idx]) {
        e.preventDefault();
        items[idx].run();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items, idx, onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[14vh] bg-black/75"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.14 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
        initial={{ opacity: 0, y: 14, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 450, damping: 32 }}
        className="w-full max-w-[500px] overflow-hidden rounded-sm border border-[#3F3F46] bg-[#141619]"
      >
        <div className="flex items-center gap-2.5 border-b border-[#272A30] px-3.5 h-11">
          <Command size={15} color={C.accent} />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ketik perintah atau cari tugas untuk fokus..."
            className="flex-1 bg-transparent text-sm text-[#E4E4E7] placeholder:text-[#71717A] outline-none"
          />
          <Kbd>ESC</Kbd>
        </div>

        <div className="max-h-[300px] overflow-y-auto p-1.5">
          {items.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#71717A]">Perintah tidak ditemukan.</p>
          ) : (
            items.map((it, i) => {
              const active = i === idx;
              return (
                <button
                  key={it.id}
                  type="button"
                  onMouseEnter={() => setIdx(i)}
                  onClick={() => {
                    it.run();
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-sm px-2.5 py-2 text-left text-[13px] transition-colors ${
                    active ? "bg-[#F97316]/15 text-[#F97316]" : "text-[#E4E4E7]"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <span className="block truncate">{it.label}</span>
                    <span className="block text-[10px] text-[#71717A]">{it.group}</span>
                  </div>
                  {it.hint && <span className="fm text-[11px] text-[#71717A]">{it.hint}</span>}
                </button>
              );
            })
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Widget sidebar                                                     */
/* ------------------------------------------------------------------ */

function TimerWidget({ timer, tasks, todayFocus, onToggle, onReset, onMode, onPick }) {
  const total = timer.mode === "focus" ? FOCUS_SEC : BREAK_SEC;
  const pct = (1 - timer.remaining / total) * 100;
  const [mm, ss] = fmtClock(timer.remaining).split(":");
  const linked = tasks.find((t) => t.id === timer.taskId);
  const options = tasks.filter((t) => !isComplete(t) || t.id === timer.taskId);
  const barColor = timer.mode === "focus" ? C.accent : C.green;

  return (
    <SpotCard className="rounded-sm border border-[#272A30] bg-[#141619]">
      <WidgetHead
        icon={TimerIcon}
        title="Focus timer"
        right={
          <span className="fm text-[11px] text-[#71717A]">
            <AnimatedNumber value={todayFocus} /> menit hari ini
          </span>
        }
      />
      <div className="relative p-4">
        <Segmented
          label="Mode timer"
          h="h-8"
          value={timer.mode}
          onChange={onMode}
          options={[
            { id: "focus", label: `Fokus ${FOCUS_MIN}` },
            { id: "break", label: `Istirahat ${BREAK_MIN}` },
          ]}
        />

        <div className="mt-5 flex items-center justify-center fm text-[54px] leading-none font-medium tracking-tight">
          <RollingDigit char={mm[0]} />
          <RollingDigit char={mm[1]} />
          <motion.span
            animate={timer.running ? { opacity: [1, 0.2, 1] } : { opacity: 1 }}
            transition={timer.running ? { duration: 1, repeat: Infinity } : { duration: 0.2 }}
            className="mx-0.5"
          >
            :
          </motion.span>
          <RollingDigit char={ss[0]} />
          <RollingDigit char={ss[1]} />
        </div>

        <div className="mt-5 h-1.5 rounded-sm bg-[#272A30] overflow-hidden">
          <motion.div
            className="h-full"
            style={{ background: barColor }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.6, ease: "linear" }}
          />
        </div>

        <div className="mt-4">
          <label htmlFor="t-task" className="block text-xs text-[#A1A1AA] mb-1.5">
            Fokus pada
          </label>
          <select
            id="t-task"
            value={linked ? linked.id : ""}
            onChange={(e) => onPick(e.target.value || null)}
            className={INPUT + " text-[13px]"}
          >
            <option value="">Tanpa tugas</option>
            {options.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex gap-2">
          <button type="button" onClick={onToggle} className={BTN_PRIMARY + " flex-1 h-9"}>
            {timer.running ? <Pause size={14} /> : <Play size={14} />}
            {timer.running ? "Jeda" : "Mulai"}
          </button>
          <button type="button" onClick={onReset} className={BTN + " h-9"} aria-label="Reset timer">
            <RotateCcw size={14} />
          </button>
        </div>
      </div>
    </SpotCard>
  );
}

function Ring({ value }) {
  const R = 34;
  return (
    <div className="relative h-[92px] w-[92px] shrink-0">
      <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="40" cy="40" r={R} fill="none" stroke={C.border} strokeWidth="5" />
        <motion.circle
          cx="40"
          cy="40"
          r={R}
          fill="none"
          stroke={C.accent}
          strokeWidth="5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: value / 100 }}
          transition={{ duration: 1, ease: EASE }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="fm text-[22px] font-semibold leading-none">
          <AnimatedNumber value={value} />
          <span className="text-xs text-[#A1A1AA]">%</span>
        </span>
      </div>
    </div>
  );
}

function MiniBars({ days, values, unit }) {
  const max = Math.max(1, ...values);
  return (
    <div className="flex items-stretch gap-2 h-[108px]">
      {days.map((d, i) => {
        const v = values[i];
        const today = i === days.length - 1;
        return (
          <div
            key={d}
            title={`${fmtDateLong(d)}: ${v} ${unit}`}
            className="group flex flex-1 flex-col items-center gap-1"
          >
            <span className="fm h-3 text-[10px] leading-3 text-[#71717A] group-hover:text-[#E4E4E7] transition-colors">
              {v || ""}
            </span>
            <div className="flex w-full flex-1 items-end">
              <motion.div
                className="w-full rounded-sm"
                style={{
                  minHeight: 2,
                  background: v === 0 ? C.border : today ? C.accent : "rgba(249,115,22,0.42)",
                }}
                initial={{ height: 0 }}
                animate={{ height: `${(v / max) * 100}%` }}
                whileHover={{ backgroundColor: C.accent }}
                transition={{ type: "spring", stiffness: 140, damping: 18, delay: i * 0.04 }}
              />
            </div>
            <span
              className="fm text-[10px] leading-3"
              style={{ color: today ? C.text : C.muted }}
            >
              {parseISO(d).toLocaleDateString("id-ID", { weekday: "short" })}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function StatsWidget({ tasks, focusLog }) {
  const [metric, setMetric] = useState("done");

  const { overall, active, late, done, days, doneByDay, focusByDay } = useMemo(() => {
    let a = 0,
      l = 0,
      d = 0,
      sum = 0;
    tasks.forEach((t) => {
      sum += progressOf(t);
      if (isComplete(t)) d++;
      else {
        a++;
        if (daysLeft(t.deadline) < 0) l++;
      }
    });
    const dayKeys = Array.from({ length: 7 }, (_, i) => addDays(i - 6));
    const doneMap = Object.fromEntries(dayKeys.map((k) => [k, 0]));
    tasks.forEach((t) => {
      if (t.completedAt) {
        const k = toISO(new Date(t.completedAt));
        if (k in doneMap) doneMap[k]++;
      }
    });
    return {
      overall: tasks.length ? Math.round(sum / tasks.length) : 0,
      active: a,
      late: l,
      done: d,
      days: dayKeys,
      doneByDay: dayKeys.map((k) => doneMap[k]),
      focusByDay: dayKeys.map((k) => focusLog[k] || 0),
    };
  }, [tasks, focusLog]);

  const values = metric === "done" ? doneByDay : focusByDay;
  const empty = values.every((v) => v === 0);

  const Stat = ({ label, value, color }) => (
    <div className="flex items-baseline justify-between border-b border-[#272A30] py-1.5 last:border-b-0">
      <span className="text-xs text-[#A1A1AA]">{label}</span>
      <span className="fm text-sm" style={{ color: color || C.text }}>
        <AnimatedNumber value={value} />
      </span>
    </div>
  );

  return (
    <SpotCard className="rounded-sm border border-[#272A30] bg-[#141619]">
      <WidgetHead icon={Activity} title="Ringkasan" />
      <div className="p-4">
        <div className="flex items-center gap-4">
          <Ring value={overall} />
          <div className="flex-1 min-w-0">
            <Stat label="Aktif" value={active} />
            <Stat label="Terlambat" value={late} color={late ? C.red : C.text} />
            <Stat label="Selesai" value={done} />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-xs text-[#A1A1AA]">7 hari terakhir</span>
          <div className="w-[160px]">
            <Segmented
              label="Metrik grafik"
              h="h-7"
              value={metric}
              onChange={setMetric}
              options={[
                { id: "done", label: "Selesai" },
                { id: "focus", label: "Fokus (m)" },
              ]}
            />
          </div>
        </div>

        <div className="mt-3">
          <MiniBars days={days} values={values} unit={metric === "done" ? "tugas selesai" : "menit fokus"} />
          {empty && (
            <p className="mt-2 text-xs text-[#71717A]">
              {metric === "done"
                ? "Belum ada tugas selesai minggu ini."
                : "Belum ada sesi fokus. Tekan ikon Play di kartu tugas."}
            </p>
          )}
        </div>
      </div>
    </SpotCard>
  );
}

function ScratchWidget({ text, onChangeText, onConvert }) {
  const rawLines = text.split("\n");
  const lines = rawLines
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim())
    .filter(Boolean);

  const convertAll = () => {
    if (!lines.length) return;
    const parsed = extractTags(lines[0]);
    onConvert({
      title: parsed.title.slice(0, 160),
      tags: parsed.tags,
      subtasks: lines.slice(1).map((t) => ({ id: uid(), text: t.slice(0, 160), done: false })),
    });
    onChangeText("");
  };

  const convertFirstLine = () => {
    if (!lines.length) return;
    const parsed = extractTags(lines[0]);
    onConvert({
      title: parsed.title.slice(0, 160),
      tags: parsed.tags,
      subtasks: [],
    });
    let removed = false;
    const next = rawLines
      .filter((l) => {
        if (!removed && l.trim()) {
          removed = true;
          return false;
        }
        return true;
      })
      .join("\n");
    onChangeText(next);
  };

  return (
    <SpotCard className="rounded-sm border border-[#272A30] bg-[#141619]">
      <WidgetHead
        icon={StickyNote}
        title="Scratchpad"
        right={<span className="fm text-[11px] text-[#71717A]">{lines.length} baris</span>}
      />
      <div className="p-3">
        <textarea
          value={text}
          onChange={(e) => onChangeText(e.target.value)}
          rows={5}
          aria-label="Catatan kilat"
          placeholder={"Tulis ide dadakan di sini.\nBaris pertama jadi judul, baris berikutnya jadi sub-task."}
          className="w-full px-2.5 py-2 rounded-sm border border-[#272A30] bg-[#0B0C0E] text-[13px] leading-relaxed text-[#E4E4E7] placeholder:text-[#71717A] focus:border-[#F97316] outline-none resize-none transition-colors"
        />
        <div className="mt-2 flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={convertFirstLine}
            disabled={!lines.length}
            title="Ubah baris pertama saja jadi tugas"
            className={BTN}
          >
            + 1 Baris
          </button>
          <button type="button" onClick={convertAll} disabled={!lines.length} className={BTN_PRIMARY}>
            Semua Jadi Tugas
          </button>
        </div>
      </div>
    </SpotCard>
  );
}

/* ------------------------------------------------------------------ */
/*  Aplikasi Utama                                                     */
/* ------------------------------------------------------------------ */

export default function TaskProjectTracker() {
  const [tasks, setTasks] = useState(loadTasks);
  const [focusLog, setFocusLog] = useState(loadFocus);
  const [syncingClassroom, setSyncingClassroom] = useState(false);

  const handleSyncClassroom = async () => {
    setSyncingClassroom(true);
    try {
      const gcrTasks = await fetchClassroomTasks();
      const activeIds = new Set(gcrTasks.map((t) => t.id));

      setTasks((prev) => {
        // Pertahankan tugas manual & tugas Classroom yang masih aktif belum dikerjakan
        const kept = prev.filter(
          (t) => !String(t.id).startsWith("gcr_") || activeIds.has(t.id)
        );
        const existingMap = new Map(kept.map((t) => [t.id, t]));

        gcrTasks.forEach((item) => {
          if (existingMap.has(item.id)) {
            const old = existingMap.get(item.id);
            existingMap.set(item.id, {
              ...old,
              deadline: item.deadline || old.deadline,
            });
          } else {
            existingMap.set(item.id, item);
          }
        });
        return Array.from(existingMap.values());
      });

      alert(
        gcrTasks.length > 0
          ? `Ditemukan ${gcrTasks.length} tugas aktif yang belum dikumpulkan.`
          : "Semua tugas Classroom semester ini sudah selesai!"
      );
    } catch (err) {
      alert("Gagal sync Classroom: " + err.message);
    } finally {
      setSyncingClassroom(false);
    }
  };
  const [scratchText, setScratchText] = useState(() => {
    try {
      return localStorage.getItem(SCRATCH_KEY) ?? "";
    } catch (e) {
      return "";
    }
  });
  const [workspaceId, setWorkspaceId] = useState(() => {
    try {
      return localStorage.getItem(WORKSPACE_KEY) || "default";
    } catch (e) {
      return "default";
    }
  });
  const [syncState, setSyncState] = useState(supabase ? "connecting" : "local");

  const [soundOn, setSoundOn] = useState(() => {
    try {
      return localStorage.getItem(SOUND_KEY) !== "0";
    } catch (e) {
      return true;
    }
  });
  const [filter, setFilter] = useState("all");
  const [activeTag, setActiveTag] = useState("");
  const [query, setQuery] = useState("");
  const [quick, setQuick] = useState("");
  const [openId, setOpenId] = useState(null);
  const [focusReq, setFocusReq] = useState(null);
  const [modal, setModal] = useState(null);
  const [wsModal, setWsModal] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [timer, setTimer] = useState({
    mode: "focus",
    taskId: null,
    remaining: FOCUS_SEC,
    running: false,
  });
  const [, setNow] = useState(Date.now());

  const fileRef = useRef(null);
  const searchRef = useRef(null);
  const rootRef = useRef(null);
  const timerRef = useRef(timer);
  const finishRef = useRef(() => {});
  const skipNextPushRef = useRef(true);
  const readySyncRef = useRef(false);
  timerRef.current = timer;

  const notify = useCallback((text, error = false) => setToast({ id: Date.now(), text, error }), []);

  // Font Google
  useEffect(() => {
    if (document.querySelector(`link[href="${FONT_HREF}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = FONT_HREF;
    document.head.appendChild(link);
  }, []);

  // Cache lokal (offline fallback)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
      /* abaikan */
    }
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem(FOCUS_KEY, JSON.stringify(focusLog));
    } catch (e) {
      /* abaikan */
    }
  }, [focusLog]);

  useEffect(() => {
    try {
      localStorage.setItem(SCRATCH_KEY, scratchText);
    } catch (e) {
      /* abaikan */
    }
  }, [scratchText]);

  useEffect(() => {
    try {
      localStorage.setItem(SOUND_KEY, soundOn ? "1" : "0");
    } catch (e) {
      /* abaikan */
    }
  }, [soundOn]);

  useEffect(() => {
    try {
      localStorage.setItem(WORKSPACE_KEY, workspaceId);
    } catch (e) {
      /* abaikan */
    }
  }, [workspaceId]);

  // 1. Ambil data awal & dengarkan perubahan real-time dari Supabase
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    readySyncRef.current = false;
    setSyncState("connecting");

    const initCloud = async () => {
      const { data, error } = await supabase
        .from("tracker_data")
        .select("*")
        .eq("id", workspaceId)
        .maybeSingle();

      if (!active) return;
      if (error) {
        setSyncState("error");
        return;
      }

      if (data) {
        skipNextPushRef.current = true;
        setTasks(sanitizeTaskList(data.tasks));
        setFocusLog(sanitizeFocus(data.focus_log));
        setScratchText(typeof data.scratchpad === "string" ? data.scratchpad : "");
      } else {
        // Jika workspace baru di Supabase, unggah data lokal saat ini sebagai data awal
        await supabase.from("tracker_data").upsert({
          id: workspaceId,
          tasks,
          focus_log: focusLog,
          scratchpad: scratchText,
          updated_at: new Date().toISOString(),
        });
      }
      readySyncRef.current = true;
      setSyncState("synced");
    };

    initCloud();

    const channel = supabase
      .channel(`tracker-${workspaceId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tracker_data",
          filter: `id=eq.${workspaceId}`,
        },
        (payload) => {
          const row = payload.new;
          if (!row) return;
          skipNextPushRef.current = true;
          setTasks(sanitizeTaskList(row.tasks));
          setFocusLog(sanitizeFocus(row.focus_log));
          setScratchText(typeof row.scratchpad === "string" ? row.scratchpad : "");
          setSyncState("synced");
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [workspaceId]);

  // 2. Kirim perubahan ke Supabase otomatis (debounce 500ms)
  useEffect(() => {
    if (!supabase || !readySyncRef.current) return;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }

    setSyncState("syncing");
    const timerPush = setTimeout(async () => {
      const { error } = await supabase.from("tracker_data").upsert({
        id: workspaceId,
        tasks,
        focus_log: focusLog,
        scratchpad: scratchText,
        updated_at: new Date().toISOString(),
      });
      setSyncState(error ? "error" : "synced");
    }, 500);

    return () => clearTimeout(timerPush);
  }, [tasks, focusLog, scratchText, workspaceId]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  // Dot grid mengikuti kursor
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const move = (e) => {
      el.style.setProperty("--gx", `${e.clientX}px`);
      el.style.setProperty("--gy", `${e.clientY}px`);
    };
    window.addEventListener("mousemove", move, { passive: true });
    return () => window.removeEventListener("mousemove", move);
  }, []);

  // Shortcut: Ctrl+K = Command Palette, N = tugas baru, / = cari
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || modal || cmdOpen || wsModal) return;
      const el = e.target;
      const tag = el?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el?.isContentEditable)
        return;
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        setModal({});
      } else if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal, cmdOpen, wsModal]);

  /* ---------- timer ---------- */
  const addFocus = (min) => {
    const k = toISO(new Date());
    setFocusLog((l) => ({ ...l, [k]: (l[k] || 0) + min }));
  };

  finishRef.current = () => {
    const t = timerRef.current;
    if (t.mode === "focus") {
      if (t.taskId) patch(t.taskId, (x) => ({ ...x, focusMin: (x.focusMin || 0) + FOCUS_MIN }));
      addFocus(FOCUS_MIN);
      setTimer({ mode: "break", taskId: t.taskId, remaining: BREAK_SEC, running: false });
      notify(`Sesi fokus ${FOCUS_MIN} menit selesai. Waktunya istirahat ${BREAK_MIN} menit.`);
    } else {
      setTimer({ mode: "focus", taskId: t.taskId, remaining: FOCUS_SEC, running: false });
      notify("Istirahat selesai. Siap fokus lagi.");
    }
    playSfx("bell", soundOn);
  };

  useEffect(() => {
    if (!timer.running) return;
    const end = Date.now() + timerRef.current.remaining * 1000;
    const id = setInterval(() => {
      const rem = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      if (rem <= 0) {
        clearInterval(id);
        finishRef.current();
      } else {
        setTimer((t) => (t.running && t.remaining !== rem ? { ...t, remaining: rem } : t));
      }
    }, 250);
    return () => clearInterval(id);
  }, [timer.running, timer.mode, timer.taskId]);

  useEffect(() => {
    const base = "Task & Project Tracker";
    document.title = timer.running
      ? `${fmtClock(timer.remaining)} ${timer.mode === "focus" ? "Fokus" : "Istirahat"} - ${base}`
      : base;
  }, [timer.running, timer.remaining, timer.mode]);

  const playTask = useCallback(
    (task) =>
      setTimer((t) =>
        t.taskId === task.id && t.mode === "focus"
          ? { ...t, running: !t.running }
          : { mode: "focus", taskId: task.id, remaining: FOCUS_SEC, running: true }
      ),
    []
  );
  const toggleTimer = () => setTimer((t) => ({ ...t, running: !t.running }));
  const resetTimer = () =>
    setTimer((t) => ({
      ...t,
      remaining: t.mode === "focus" ? FOCUS_SEC : BREAK_SEC,
      running: false,
    }));
  const setMode = (mode) =>
    setTimer((t) => ({
      ...t,
      mode,
      remaining: mode === "focus" ? FOCUS_SEC : BREAK_SEC,
      running: false,
    }));
  const pickTask = (id) => setTimer((t) => ({ ...t, taskId: id }));

  /* ---------- aksi tugas ---------- */
  const patch = (id, fn) =>
    setTasks((ts) =>
      ts.map((t) => {
        if (t.id !== id) return t;
        const wasDone = isComplete(t);
        const updated = withCompletion(fn(t));
        const nowDone = isComplete(updated);
        if (!wasDone && nowDone) playSfx("complete", soundOn);
        else playSfx("tick", soundOn);
        return updated;
      })
    );

  const handlers = {
    toggleTask: (t) =>
      patch(t.id, (x) => {
        const c = isComplete(x);
        return x.subtasks.length
          ? { ...x, subtasks: x.subtasks.map((s) => ({ ...s, done: !c })) }
          : { ...x, done: !c };
      }),
    onAdd: (id, text) =>
      patch(id, (x) => ({
        ...x,
        done: false,
        subtasks: [...x.subtasks, { id: uid(), text: text.slice(0, 160), done: false }],
      })),
    onToggle: (id, sid) =>
      patch(id, (x) => ({
        ...x,
        subtasks: x.subtasks.map((s) => (s.id === sid ? { ...s, done: !s.done } : s)),
      })),
    onRemove: (id, sid) =>
      patch(id, (x) => ({ ...x, subtasks: x.subtasks.filter((s) => s.id !== sid) })),
    onEdit: (t) => setModal({ task: t }),
    onDelete: (t) => {
      if (!window.confirm(`Hapus "${t.title}"?`)) return;
      setTasks((ts) => ts.filter((x) => x.id !== t.id));
      setOpenId((o) => (o === t.id ? null : o));
    },
  };

  const addTask = (data) => {
    const t = withCompletion({
      id: uid(),
      done: false,
      createdAt: Date.now(),
      focusMin: 0,
      completedAt: null,
      category: filter === "proyek" ? "proyek" : "kuliah",
      priority: "med",
      deadline: addDays(7),
      tags: [],
      subtasks: [],
      ...data,
    });
    setTasks((ts) => [t, ...ts]);
    playSfx("tick", soundOn);
    return t;
  };

  const saveModal = (data) => {
    if (modal?.task) {
      const { subtasks, ...rest } = data;
      patch(modal.task.id, (x) => ({ ...x, ...rest }));
    } else {
      const t = addTask(data);
      if (data.subtasks.length) setOpenId(t.id);
    }
    setModal(null);
  };

  const submitQuick = (e) => {
    e.preventDefault();
    const raw = quick.trim();
    if (!raw) return;
    const parsed = extractTags(raw);
    addTask({ title: parsed.title.slice(0, 160), tags: parsed.tags });
    setQuick("");
    setQuery("");
  };

  const convertScratch = (data) => {
    const t = addTask(data);
    setQuery("");
    if (data.subtasks.length) setOpenId(t.id);
    notify("Catatan dijadikan tugas baru.");
  };

  const toggleOpen = (id) => {
    setFocusReq(null);
    setOpenId((o) => (o === id ? null : id));
  };
  const openWithInput = (id) => {
    setOpenId(id);
    setFocusReq((r) => ({ id, n: (r?.n || 0) + 1 }));
  };

  const reorderVisible = (newVis) =>
    setTasks((ts) => {
      const map = new Map(ts.map((t) => [t.id, t]));
      const ids = new Set(newVis.map((t) => t.id));
      let i = 0;
      return ts.map((t) => (ids.has(t.id) ? map.get(newVis[i++].id) : t));
    });

  const sortAuto = useCallback(() => {
    setTasks((ts) =>
      [...ts].sort((a, b) => {
        const ca = isComplete(a) ? 1 : 0;
        const cb = isComplete(b) ? 1 : 0;
        if (ca !== cb) return ca - cb;
        if (a.deadline !== b.deadline) return a.deadline < b.deadline ? -1 : 1;
        return PRIORITIES[a.priority].rank - PRIORITIES[b.priority].rank;
      })
    );
    notify("Diurutkan berdasarkan deadline terdekat.");
  }, [notify]);

  /* ---------- export / import ---------- */
  const exportJSON = useCallback(() => {
    const payload = { version: 2, exportedAt: new Date().toISOString(), tasks, focus: focusLog };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tracker-${toISO(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`${tasks.length} tugas diekspor ke JSON.`);
  }, [tasks, focusLog, notify]);

  const importJSON = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const list = Array.isArray(data) ? data : data?.tasks;
        if (!Array.isArray(list)) throw new Error("format");
        const clean = sanitizeTaskList(list);
        if (!clean.length) throw new Error("kosong");
        if (
          !window.confirm(
            `Ganti ${tasks.length} tugas saat ini dengan ${clean.length} tugas dari file?`
          )
        )
          return;
        setTasks(clean);
        if (!Array.isArray(data) && data.focus) setFocusLog(sanitizeFocus(data.focus));
        setOpenId(null);
        notify(`${clean.length} tugas berhasil diimpor.`);
      } catch (err) {
        notify("File tidak valid. Gunakan file JSON hasil Export dari aplikasi ini.", true);
      }
    };
    reader.readAsText(file);
  };

  /* ---------- turunan data & streak ---------- */
  const streak = useMemo(() => {
    const activeDays = new Set();
    tasks.forEach((t) => {
      if (t.completedAt) activeDays.add(toISO(new Date(t.completedAt)));
    });
    Object.entries(focusLog).forEach(([k, v]) => {
      if (v > 0) activeDays.add(k);
    });

    let count = 0;
    let offset = activeDays.has(addDays(0)) ? 0 : -1;
    while (activeDays.has(addDays(offset))) {
      count++;
      offset--;
    }
    return count;
  }, [tasks, focusLog]);

  const counts = useMemo(
    () => ({
      all: tasks.length,
      kuliah: tasks.filter((t) => t.category === "kuliah").length,
      proyek: tasks.filter((t) => t.category === "proyek").length,
    }),
    [tasks]
  );

  const q = query.trim().toLowerCase();
  const visible = useMemo(
    () =>
      tasks.filter((t) => {
        if (filter !== "all" && t.category !== filter) return false;
        if (activeTag && !(t.tags || []).includes(activeTag)) return false;
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          CATEGORY_LABEL[t.category].toLowerCase().includes(q) ||
          (t.tags || []).some((tg) => tg.includes(q.replace(/^#/, ""))) ||
          t.subtasks.some((s) => s.text.toLowerCase().includes(q))
        );
      }),
    [tasks, filter, activeTag, q]
  );

  const todayFocus = focusLog[toISO(new Date())] || 0;
  const todayLabel = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const syncBadge = {
    synced: { icon: Cloud, color: C.green, text: "Synced" },
    syncing: { icon: Cloud, color: C.accent, text: "Syncing" },
    connecting: { icon: Cloud, color: C.sub, text: "Connecting" },
    error: { icon: CloudOff, color: C.red, text: "Offline" },
    local: { icon: CloudOff, color: C.muted, text: "Local" },
  }[syncState];
  const SyncIcon = syncBadge.icon;

  /* ---------- render ---------- */
  return (
    <MotionConfig reducedMotion="user">
      <style>{CSS}</style>

      <div
        ref={rootRef}
        className="tpt relative min-h-screen overflow-x-hidden bg-[#0B0C0E] text-[#E4E4E7] antialiased"
      >
        <div aria-hidden="true" className="dots-base pointer-events-none fixed inset-0" />
        <div aria-hidden="true" className="dots-glow pointer-events-none fixed inset-0" />

        <div className="relative z-[1] mx-auto w-full max-w-[1180px] px-4 py-8">
          <motion.div variants={PAGE} initial="hidden" animate="show">
            {/* Header */}
            <motion.header
              variants={ITEM}
              className="flex flex-wrap items-end justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="fd text-[24px] font-bold tracking-tight">
                    <ScrambleText text="Task & Project Tracker" />
                  </h1>
                  <span
                    title="Streak hari berturut-turut"
                    className="fm inline-flex items-center gap-1 h-6 px-2 rounded-sm border border-[#272A30] bg-[#141619] text-xs text-[#F97316]"
                  >
                    <Flame size={13} fill={streak > 0 ? C.accent : "none"} />
                    {streak}d
                  </span>
                  <button
                    type="button"
                    onClick={() => setWsModal(true)}
                    title={`Klik untuk atur Workspace Key (${workspaceId})`}
                    style={{ color: syncBadge.color }}
                    className="fm inline-flex items-center gap-1.5 h-6 px-2 rounded-sm border border-[#272A30] bg-[#141619] text-[11px] hover:border-[#3F3F46] transition-colors"
                  >
                    <SyncIcon size={12} />
                    {syncBadge.text}
                  </button>
                </div>
                <p className="fm mt-1 text-xs text-[#A1A1AA]">{todayLabel}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWsModal(true)}
                  className={BTN}
                  title="Atur kode sinkronisasi HP & PC"
                >
                  <KeyRound size={13} />
                  <span className="fm text-xs">{workspaceId}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCmdOpen(true)}
                  className={BTN}
                  title="Command Palette (Ctrl + K)"
                >
                  <Command size={13} />
                  <Kbd>Ctrl K</Kbd>
                </button>
                <button
                  type="button"
                  onClick={() => setSoundOn((s) => !s)}
                  className={BTN}
                  aria-label={soundOn ? "Matikan efek suara" : "Nyalakan efek suara"}
                >
                  {soundOn ? <Volume2 size={14} color={C.accent} /> : <VolumeX size={14} />}
                </button>
                <button
                  onClick={handleSyncClassroom}
                  disabled={syncingClassroom}
                  className="px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900/80 hover:border-orange-500/50 text-xs text-zinc-200 transition"
                >
                  {syncingClassroom ? "Syncing..." : "Classroom"}
                </button>
                <button type="button" onClick={exportJSON} className={BTN}>
                  <Download size={14} /> Export
                </button>
                <button type="button" onClick={() => fileRef.current?.click()} className={BTN}>
                  <Upload size={14} /> Import
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={importJSON}
                  className="hidden"
                  aria-hidden="true"
                  tabIndex={-1}
                />
                <button type="button" onClick={() => setModal({})} className={BTN_PRIMARY}>
                  <Plus size={14} strokeWidth={2.5} /> Tugas baru
                  <span className="fm ml-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-sm border border-[#0B0C0E]/40 px-1 text-[11px]">
                    N
                  </span>
                </button>
              </div>
            </motion.header>

            <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
              {/* Kolom kiri */}
              <div className="flex min-w-0 flex-col gap-3">
                <motion.div variants={ITEM} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search
                      size={14}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#71717A]"
                    />
                    <input
                      ref={searchRef}
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setQuery("");
                          e.currentTarget.blur();
                        }
                      }}
                      placeholder="Cari tugas, sub-task, atau #tag"
                      aria-label="Cari tugas"
                      className={INPUT + " pl-9 pr-10"}
                    />
                    <div className="absolute right-2.5 top-1/2 -translate-y-1/2">
                      {query ? (
                        <button
                          type="button"
                          onClick={() => setQuery("")}
                          aria-label="Hapus pencarian"
                          className="text-[#71717A] hover:text-[#E4E4E7] transition-colors"
                        >
                          <X size={14} />
                        </button>
                      ) : (
                        <Kbd>/</Kbd>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={sortAuto}
                    className={BTN + " h-9"}
                    title="Urutkan berdasarkan deadline terdekat"
                  >
                    <ArrowUpDown size={14} /> Urutkan
                  </button>
                </motion.div>

                <motion.nav
                  variants={ITEM}
                  className="flex items-center justify-between border-b border-[#272A30]"
                  aria-label="Filter kategori"
                >
                  <div className="flex items-center">
                    {FILTERS.map((f) => {
                      const on = filter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setFilter(f.id)}
                          aria-pressed={on}
                          className="relative flex h-10 items-center gap-2 pr-5 text-[13px] transition-colors"
                          style={{ color: on ? C.text : C.muted }}
                        >
                          <span className="relative">
                            {f.label}
                            {on && (
                              <motion.span
                                layoutId="tab-underline"
                                className="absolute -bottom-[11px] left-0 right-0 h-[2px] bg-[#F97316]"
                                transition={{ type: "spring", stiffness: 500, damping: 36 }}
                              />
                            )}
                          </span>
                          <span className="fm text-[11px] text-[#71717A]">{counts[f.id]}</span>
                        </button>
                      );
                    })}
                  </div>

                  {activeTag && (
                    <button
                      type="button"
                      onClick={() => setActiveTag("")}
                      className="fm inline-flex items-center gap-1 h-6 px-2 rounded-sm border border-[#F97316] bg-[#F97316]/10 text-[11px] text-[#F97316]"
                    >
                      <Tag size={11} /> #{activeTag} <X size={11} />
                    </button>
                  )}
                </motion.nav>

                <motion.form variants={ITEM} onSubmit={submitQuick} className="relative">
                  <Plus
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#F97316]"
                  />
                  <input
                    value={quick}
                    onChange={(e) => setQuick(e.target.value)}
                    placeholder={`Tambah cepat ke ${
                      filter === "proyek" ? "Proyek Pribadi" : "Tugas Kuliah"
                    } (gunakan #tag jika perlu)...`}
                    aria-label="Tambah tugas cepat"
                    className={INPUT + " pl-9 pr-10"}
                    maxLength={160}
                  />
                  {quick.trim() && (
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71717A]">
                      <CornerDownLeft size={13} />
                    </span>
                  )}
                </motion.form>

                <div>
                  <div className="mb-2 flex items-center justify-between text-xs text-[#71717A]">
                    <span>
                      <span className="fm text-[#A1A1AA]">{visible.length}</span>{" "}
                      {q || activeTag ? "tugas cocok" : "tugas"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      Seret <GripVertical size={12} /> untuk mengurutkan
                    </span>
                  </div>

                  {visible.length === 0 ? (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, ease: EASE }}
                      className="rounded-sm border border-dashed border-[#272A30] px-4 py-12 text-center"
                    >
                      <p className="text-sm text-[#A1A1AA]">
                        {q || activeTag
                          ? "Tidak ada tugas yang cocok dengan filter."
                          : tasks.length === 0
                          ? "Belum ada tugas."
                          : "Tidak ada tugas di kategori ini."}
                      </p>
                      <p className="mt-2 inline-flex items-center gap-2 text-[13px] text-[#71717A]">
                        Tekan <Kbd>N</Kbd> untuk menambah tugas baru.
                      </p>
                    </motion.div>
                  ) : (
                    <Reorder.Group
                      key={`${filter}-${activeTag}`}
                      axis="y"
                      values={visible}
                      onReorder={reorderVisible}
                      className="flex flex-col gap-2"
                    >
                      <AnimatePresence>
                        {visible.map((t, i) => (
                          <TaskRow
                            key={t.id}
                            task={t}
                            index={i}
                            open={openId === t.id}
                            focusToken={focusReq?.id === t.id ? focusReq.n : 0}
                            onToggleOpen={toggleOpen}
                            onAddSub={openWithInput}
                            onSelectTag={setActiveTag}
                            activeTag={activeTag}
                            handlers={handlers}
                            timer={timer.taskId === t.id ? timer : null}
                            onPlay={playTask}
                          />
                        ))}
                      </AnimatePresence>
                    </Reorder.Group>
                  )}
                </div>

                <p className="text-xs text-[#71717A]">
                  {supabase
                    ? `Tersinkronisasi otomatis ke Supabase (Workspace: ${workspaceId}).`
                    : "Tersimpan lokal di browser. Tambahkan konfigurasi .env Supabase untuk sinkronisasi cloud."}
                </p>
              </div>

              {/* Kolom kanan: widget */}
              <aside className="flex flex-col gap-3 lg:sticky lg:top-6">
                <motion.div variants={ITEM}>
                  <TimerWidget
                    timer={timer}
                    tasks={tasks}
                    todayFocus={todayFocus}
                    onToggle={toggleTimer}
                    onReset={resetTimer}
                    onMode={setMode}
                    onPick={pickTask}
                  />
                </motion.div>
                <motion.div variants={ITEM}>
                  <StatsWidget tasks={tasks} focusLog={focusLog} />
                </motion.div>
                <motion.div variants={ITEM}>
                  <ScratchWidget
                    text={scratchText}
                    onChangeText={setScratchText}
                    onConvert={convertScratch}
                  />
                </motion.div>
              </aside>
            </div>
          </motion.div>
        </div>

        {/* Workspace Sync Modal */}
        <AnimatePresence>
          {wsModal && (
            <WorkspaceModal
              key="ws"
              currentId={workspaceId}
              onClose={() => setWsModal(false)}
              onApply={(newId) => {
                setWorkspaceId(newId);
                notify(`Terhubung ke workspace "${newId}".`);
              }}
            />
          )}
        </AnimatePresence>

        {/* Command Palette */}
        <AnimatePresence>
          {cmdOpen && (
            <CommandPalette
              key="cmd"
              tasks={tasks}
              onClose={() => setCmdOpen(false)}
              onNewTask={() => setModal({})}
              onPlayTask={playTask}
              onFilter={setFilter}
              onSort={sortAuto}
              onExport={exportJSON}
            />
          )}
        </AnimatePresence>

        {/* Modal */}
        <AnimatePresence>
          {modal && (
            <TaskModal
              key="modal"
              initial={modal.task}
              onClose={() => setModal(null)}
              onSave={saveModal}
            />
          )}
        </AnimatePresence>

        {/* Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              role="status"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className="fixed bottom-4 right-4 z-50 max-w-[340px] rounded-sm border bg-[#141619] px-3 py-2 text-[13px]"
              style={{
                borderColor: toast.error ? C.red : C.border,
                color: toast.error ? C.red : C.text,
              }}
            >
              {toast.text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}