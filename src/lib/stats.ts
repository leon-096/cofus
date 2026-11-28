import type { StatEvent, StreakState } from "./types";

// ── day helpers (all local time) ─────────────────────────────────────────────

export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayKey(): string {
  return dayKey(new Date());
}

export function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

/** Start of the week containing `d`. Weeks start on Sunday (user preference). */
export function startOfWeek(d: Date): Date {
  const out = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  out.setDate(out.getDate() - out.getDay()); // Sunday = 0
  return out;
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function fmtDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${s}s`;
}

export function fmtClock(totalSeconds: number, showHours = true): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (showHours && (h > 0 || s >= 3600)) {
    return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

// ── aggregation ──────────────────────────────────────────────────────────────

export type RangeId = "today" | "week" | "month" | "3months" | "6months" | "1year" | "all";

export const RANGES: { id: RangeId; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
  { id: "3months", label: "3 Months" },
  { id: "6months", label: "6 Months" },
  { id: "1year", label: "1 Year" },
  { id: "all", label: "All Time" },
];

function rangeStart(range: RangeId): Date | null {
  const now = new Date();
  switch (range) {
    case "today": return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    case "week": return startOfWeek(now);
    case "month": return startOfMonth(now);
    case "3months": return startOfMonth(addDays(now, -90));
    case "6months": return startOfMonth(addDays(now, -183));
    case "1year": return startOfMonth(addDays(now, -365));
    case "all": return null;
  }
}

export interface RangeSummary {
  focusSeconds: number;
  breakSeconds: number;
  timers: number;
  tasksCompleted: number;
  /** daily buckets for the chart: [{day, seconds}] oldest first */
  buckets: { day: string; seconds: number }[];
  /** bucket label width (days per bucket) */
  bucketDays: number;
}

export function summarize(events: StatEvent[], range: RangeId): RangeSummary {
  const start = rangeStart(range);
  const startTs = start ? start.getTime() : 0;
  let focusSeconds = 0;
  let breakSeconds = 0;
  let timers = 0;
  let tasksCompleted = 0;
  const perDay = new Map<string, number>();

  for (const ev of events) {
    if (ev.ts < startTs) continue;
    if (ev.kind === "focus") {
      focusSeconds += ev.seconds;
      if (ev.completed) timers++;
      perDay.set(ev.day, (perDay.get(ev.day) ?? 0) + ev.seconds);
    } else if (ev.kind === "break") {
      breakSeconds += ev.seconds;
    } else if (ev.kind === "task") {
      tasksCompleted++;
    }
  }

  // chart buckets
  const days: { day: string; seconds: number }[] = [];
  const firstDay = start ? start : (() => {
    const keys = [...perDay.keys()].sort();
    return keys.length ? new Date(keys[0] + "T00:00:00") : new Date();
  })();
  const totalDays = Math.max(1, Math.ceil((Date.now() - firstDay.getTime()) / 86400000) + 1);
  const bucketDays = totalDays <= 31 ? 1 : totalDays <= 100 ? 7 : totalDays <= 220 ? 14 : totalDays <= 800 ? 30 : 90;
  const bucketCount = Math.min(48, Math.ceil(totalDays / bucketDays));
  for (let i = 0; i < bucketCount; i++) {
    const bStart = addDays(firstDay, i * bucketDays);
    const key = dayKey(bStart);
    let seconds = 0;
    for (let j = 0; j < bucketDays; j++) {
      seconds += perDay.get(dayKey(addDays(bStart, j))) ?? 0;
    }
    days.push({ day: key, seconds });
  }

  return { focusSeconds, breakSeconds, timers, tasksCompleted, buckets: days, bucketDays };
}

/** Focus score: focus minutes vs daily goal, capped at 100. */
export function focusScore(focusSecondsToday: number, goalMinutes: number): number {
  if (goalMinutes <= 0) return 0;
  return Math.min(100, Math.round((focusSecondsToday / 60 / goalMinutes) * 100));
}

/** Streak: bumps when a focus timer COMPLETES (user's choice). */
export function applyFocusCompletion(streak: StreakState, day: string): StreakState {
  if (streak.lastDay === day) return streak;
  const yesterday = dayKey(addDays(new Date(), -1));
  const length = streak.lastDay === yesterday ? streak.length + 1 : 1;
  return { length, longest: Math.max(streak.longest, length), lastDay: day };
}

/** Recompute streak after gaps: if the last completion is older than yesterday, reset to 0. */
export function decayStreak(streak: StreakState): StreakState {
  if (!streak.lastDay) return streak;
  const today = todayKey();
  const yesterday = dayKey(addDays(new Date(), -1));
  if (streak.lastDay === today || streak.lastDay === yesterday) return streak;
  return { ...streak, length: 0 };
}

/** Log a completed task to the stats store (IDB + cache + event bus). */
export function logTaskCompletion(timerMode: StatEvent["timerMode"]): void {
  void import("./idb").then(async ({ addEvent, pushToCache }) => {
    const { ulid } = await import("./ulid");
    const ev: StatEvent = {
      id: ulid(),
      day: todayKey(),
      ts: Date.now(),
      kind: "task",
      seconds: 0,
      completed: true,
      timerMode,
    };
    await addEvent(ev);
    pushToCache(ev);
    window.dispatchEvent(new CustomEvent("cofus:stats-changed"));
  });
}
