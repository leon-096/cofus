"use client";
import { useEffect, useState } from "react";
import { Play, Pause } from "lucide-react";
import { useTimerStore } from "@/lib/stores/timer";
import { fmtDisplay } from "./TimerDisplay";
import type { ThemeDef } from "@/lib/types";

/**
 * Ambient mode: distraction-free. A running timer shrinks to a mini widget top-right.
 */
export default function AmbientMode({ theme }: { theme: ThemeDef }) {
  const settings = useTimerStore((s) => s.settings);
  const running = useTimerStore((s) => s.running);
  const endAt = useTimerStore((s) => s.endAt);
  const remainingMs = useTimerStore((s) => s.remainingMs);
  const stopwatchMs = useTimerStore((s) => s.stopwatchMs);
  const runStartedAt = useTimerStore((s) => s.runStartedAt);
  const segment = useTimerStore((s) => s.segment);
  const [, setT] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setT((v) => v + 1), 250);
    return () => window.clearInterval(id);
  }, [running]);

  const display =
    settings.mode === "stopwatch"
      ? stopwatchMs + (running && runStartedAt ? Date.now() - runStartedAt : 0)
      : running && endAt
        ? Math.max(0, endAt - Date.now())
        : remainingMs;

  return (
    <section className="relative flex flex-1 items-start justify-end p-5 pb-28">
      {running ? (
        <div className="cofus-glass rounded-2xl px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60">
                {segment === "focus" ? "Focus" : segment === "shortBreak" ? "Short break" : "Long break"}
              </div>
              <div className="text-2xl font-medium text-white/95 tabular-nums">
                {fmtDisplay(display, settings.mode === "stopwatch")}
              </div>
            </div>
            <button
              onClick={() => useTimerStore.getState().pause()}
              aria-label="Pause timer"
              className="flex h-10 w-10 items-center justify-center rounded-full"
              style={{ background: theme.accent, color: "#0b0f14" }}
            >
              <Pause className="h-5 w-5" />
            </button>
            <button
              onClick={() => {
                const st = useTimerStore.getState();
                st.resetFullCycle();
              }}
              className="rounded-full border border-white/25 px-3 py-1.5 text-xs font-semibold text-white/80 hover:text-white"
            >
              End session
            </button>
          </div>
        </div>
      ) : (
        <div className="cofus-glass flex items-center gap-3 rounded-2xl px-4 py-3">
          <div className="text-right">
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60">Timer paused</div>
            <div className="text-2xl font-medium text-white/95 tabular-nums">
              {fmtDisplay(display, settings.mode === "stopwatch")}
            </div>
          </div>
          <button
            onClick={() => useTimerStore.getState().start()}
            aria-label="Start timer"
            className="flex h-10 w-10 items-center justify-center rounded-full"
            style={{ background: theme.accent, color: "#0b0f14" }}
          >
            <Play className="h-5 w-5 translate-x-0.5" />
          </button>
        </div>
      )}
    </section>
  );
}
