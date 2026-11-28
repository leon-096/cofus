"use client";
import { useEffect, useMemo, useState } from "react";
import {
  RANGES, summarize, focusScore, fmtDuration, todayKey, type RangeId,
} from "@/lib/stats";
import { ensureEvents } from "@/lib/idb";
import { STATS_CHANGED_EVENT } from "@/lib/events";
import { useMetaStore } from "@/lib/stores/meta";
import { useUiStore } from "@/lib/stores/ui";
import { useTimerStore } from "@/lib/stores/timer";
import { Flame, Timer, ListChecks, Coffee, Gauge, Clock3 } from "lucide-react";
import type { StatEvent, ThemeDef } from "@/lib/types";

export default function StatsView({ theme, compact = false }: { theme: ThemeDef; compact?: boolean }) {
  const [range, setRange] = useState<RangeId>("today");
  const [events, setEvents] = useState<StatEvent[]>([]);
  const dailyGoalMinutes = useUiStore((s) => s.prefs.dailyGoalMinutes);
  const streaks = useMetaStore((s) => s.streaks);

  useEffect(() => {
    let alive = true;
    const load = () => {
      ensureEvents().then((evs) => {
        if (alive) setEvents([...evs]);
      });
    };
    load();
    window.addEventListener(STATS_CHANGED_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(STATS_CHANGED_EVENT, load);
    };
  }, []);

  const summary = useMemo(() => summarize(events, range), [events, range]);

  const yesterdayScore = useMemo(() => {
    const y = new Date();
    y.setDate(y.getDate() - 1);
    const yKey = todayKeyOf(y);
    const focusSec = events.filter((e) => e.kind === "focus" && e.day === yKey).reduce((a, e) => a + e.seconds, 0);
    return focusScore(focusSec, dailyGoalMinutes);
  }, [events, dailyGoalMinutes]);

  const daysInRange = useMemo(() => {
    if (range === "today") return 1;
    if (summary.buckets.length === 0) return 1;
    return Math.max(1, summary.buckets.length * summary.bucketDays);
  }, [range, summary]);

  const score = range === "today"
    ? focusScore(summary.focusSeconds, dailyGoalMinutes)
    : focusScore(summary.focusSeconds / daysInRange, dailyGoalMinutes);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Stats range">
        {RANGES.map((r) => (
          <button
            key={r.id}
            role="tab"
            aria-selected={range === r.id}
            onClick={() => setRange(r.id)}
            className="rounded-full px-3 py-1 text-xs font-medium"
            style={range === r.id ? { background: theme.accent, color: "#0b0f14" } : { background: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.8)" }}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <StatCard icon={Flame} label="Current streak" value={`${streaks.length} day${streaks.length === 1 ? "" : "s"}`} sub={`Longest: ${streaks.longest}`} accent={theme.accent} />
        <StatCard icon={Clock3} label="Focus time" value={fmtDuration(summary.focusSeconds)} accent={theme.accent} />
        <StatCard icon={Gauge} label="Focus score" value={String(score)} sub={range === "today" ? `Yesterday: ${yesterdayScore}` : `Daily avg · goal ${dailyGoalMinutes}m`} accent={theme.accent} />
        <StatCard icon={ListChecks} label="Tasks completed" value={String(summary.tasksCompleted)} accent={theme.accent} />
        <StatCard icon={Timer} label="Timers" value={String(summary.timers)} accent={theme.accent} />
        <StatCard icon={Coffee} label="Break time" value={fmtDuration(summary.breakSeconds)} accent={theme.accent} />
      </div>

      <div className="rounded-2xl bg-white/5 p-3">
        <div className="mb-2 flex items-center justify-between text-xs text-white/60">
          <span>Daily focus minutes</span>
          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-sm" style={{ background: theme.accent }} /> bars</span>
            <span className="flex items-center gap-1"><span className="inline-block h-0.5 w-4 rounded" style={{ background: "#ffffffaa" }} /> trend</span>
          </span>
        </div>
        <FocusChart buckets={summary.buckets} accent={theme.accent} />
      </div>

      {!compact && (
        <p className="text-[11px] leading-relaxed text-white/45">
          Focus score = daily focus minutes divided by your daily goal, capped at 100.
          Streaks tick when a focus timer completes. Weeks start on Sunday.
        </p>
      )}
    </div>
  );
}

function todayKeyOf(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function StatCard({
  icon: Icon, label, value, sub, accent,
}: {
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  label: string;
  value: string;
  sub?: string;
  accent: string;
}) {
  return (
    <div className="rounded-2xl bg-white/5 p-3">
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-white/55">
        <Icon className="h-3.5 w-3.5" style={{ color: accent }} />
        {label}
      </div>
      <div className="mt-1 text-xl font-semibold text-white/95">{value}</div>
      {sub && <div className="text-[11px] text-white/50">{sub}</div>}
    </div>
  );
}

function FocusChart({ buckets, accent }: { buckets: { day: string; seconds: number }[]; accent: string }) {
  const W = 560;
  const H = 130;
  const n = Math.max(1, buckets.length);
  const max = Math.max(60, ...buckets.map((b) => b.seconds));
  const gap = W / n;
  const barW = Math.max(3, gap * 0.62);

  // 7-day moving-average trend line
  const points = buckets.map((b, i) => {
    const start = Math.max(0, i - 6);
    const slice = buckets.slice(start, i + 1);
    const avg = slice.reduce((a, x) => a + x.seconds, 0) / slice.length;
    return { x: i * gap + gap / 2, y: H - 8 - (avg / max) * (H - 24) };
  });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-[130px] w-full" role="img" aria-label="Focus minutes chart">
      <line x1="0" y1={H - 8} x2={W} y2={H - 8} stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
      {buckets.map((b, i) => {
        const h = Math.max(2, (b.seconds / max) * (H - 24));
        return (
          <rect
            key={`${b.day}-${i}`}
            x={i * gap + (gap - barW) / 2}
            y={H - 8 - h}
            width={barW}
            height={h}
            rx={Math.min(4, barW / 2)}
            fill={accent}
            opacity={0.9}
          />
        );
      })}
      {points.length > 1 && (
        <polyline
          points={points.map((p) => `${p.x},${p.y}`).join(" ")}
          fill="none"
          stroke="rgba(255,255,255,0.75)"
          strokeWidth="1.6"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

/** Goal editor used in the Stats settings tab. */
export function GoalEditor({ theme }: { theme: ThemeDef }) {
  const dailyGoalMinutes = useUiStore((s) => s.prefs.dailyGoalMinutes);
  const updatePrefs = useUiStore((s) => s.updatePrefs);
  const [val, setVal] = useState(String(Math.round(dailyGoalMinutes)));

  const commit = () => {
    const n = Math.max(0, Math.min(1440, Number(val) || 0));
    updatePrefs({ dailyGoalMinutes: n });
    setVal(String(n));
  };

  return (
    <div className="flex items-center gap-2">
      <input
        value={val}
        onChange={(e) => setVal(e.target.value.replace(/[^\d]/g, ""))}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        inputMode="numeric"
        aria-label="Daily focus goal in minutes"
        className="w-24 rounded-xl bg-white/10 px-3 py-1.5 text-sm text-white/95 outline-none"
      />
      <span className="text-sm text-white/60">minutes per day</span>
      <span
        className="ml-auto rounded-full px-3 py-1 text-xs font-medium"
        style={{ background: `${theme.accent}33`, color: theme.accent }}
      >
        {Math.round((dailyGoalMinutes / 60) * 10) / 10}h goal
      </span>
    </div>
  );
}
