"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { toast } from "sonner";
import { useTimerStore, segmentDuration } from "@/lib/stores/timer";
import { useMetaStore } from "@/lib/stores/meta";
import { useTasksStore, getLinkedTask } from "@/lib/stores/tasks";
import { soundEngine } from "@/lib/audio/engine";
import { addEvent, pushToCache, ensureEvents } from "@/lib/idb";
import { todayKey, fmtDuration } from "@/lib/stats";
import { ulid } from "@/lib/ulid";
import { STATS_CHANGED_EVENT, TASK_PROMPT_EVENT, emitStatsChanged } from "@/lib/events";
import type { SegmentKind } from "@/lib/types";

export { STATS_CHANGED_EVENT, TASK_PROMPT_EVENT };

function fireConfetti(): void {
  try {
    const base = { spread: 70, ticks: 220, gravity: 0.9, decay: 0.92, startVelocity: 38 };
    confetti({ ...base, particleCount: 90, origin: { x: 0.5, y: 0.62 }, angle: 60, spread: 60 });
    confetti({ ...base, particleCount: 90, origin: { x: 0.5, y: 0.62 }, angle: 120, spread: 60 });
  } catch {
    // decoration only
  }
}

function notify(title: string, body: string): void {
  try {
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      new Notification(title, { body, silent: false });
    }
  } catch {
    // ignore
  }
}

export interface TimerEngine {
  /** what the UI displays, in ms */
  displayMs: number;
  running: boolean;
  /** 0..1 through the current segment (stopwatch wraps at 1h) */
  progress: number;
  segment: SegmentKind;
  start: () => void;
  pause: () => void;
  toggle: () => void;
  resetCurrent: () => void;
  resetFullCycle: () => void;
  endSession: () => void;
  skip: () => void;
  /** total focus seconds logged today (refreshed from the IDB cache) */
  todayFocusSeconds: number;
}

export function useTimerEngine(): TimerEngine {
  const settings = useTimerStore((s) => s.settings);
  const segment = useTimerStore((s) => s.segment);
  const running = useTimerStore((s) => s.running);
  const endAt = useTimerStore((s) => s.endAt);
  const remainingMs = useTimerStore((s) => s.remainingMs);
  const stopwatchMs = useTimerStore((s) => s.stopwatchMs);
  const runStartedAt = useTimerStore((s) => s.runStartedAt);

  const [tick, setTick] = useState(0);
  const [todayFocusSeconds, setTodayFocusSeconds] = useState(0);
  const todayFocusRef = useRef(0);
  const completingRef = useRef(false);

  // keep today's focus total fresh (for the completion toast)
  useEffect(() => {
    let alive = true;
    const refresh = () => {
      ensureEvents().then((events) => {
        if (!alive) return;
        const t = todayKey();
        const total = events
          .filter((e) => e.kind === "focus" && e.day === t)
          .reduce((a, e) => a + e.seconds, 0);
        todayFocusRef.current = total;
        setTodayFocusSeconds(total);
      });
    };
    refresh();
    window.addEventListener(STATS_CHANGED_EVENT, refresh);
    return () => {
      alive = false;
      window.removeEventListener(STATS_CHANGED_EVENT, refresh);
    };
  }, []);

  // ticking: only while running; drift-free because display derives from endAt
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 250);
    return () => window.clearInterval(id);
  }, [running]);

  const logSegment = useCallback((kind: "focus" | "break", seconds: number, completed: boolean) => {
    if (seconds <= 0 && !completed) return;
    const mode = useTimerStore.getState().settings.mode;
    const ev = {
      id: ulid(),
      day: todayKey(),
      ts: Date.now(),
      kind,
      seconds: Math.max(0, Math.round(seconds)),
      completed,
      timerMode: mode,
    };
    void addEvent(ev);
    pushToCache(ev);
    emitStatsChanged();
  }, []);

  const focusElapsedSeconds = useCallback((): number => {
    const st = useTimerStore.getState();
    if (st.settings.mode === "stopwatch") {
      return st.stopwatchMs / 1000 + (st.running && st.runStartedAt ? (Date.now() - st.runStartedAt) / 1000 : 0);
    }
    const full = segmentDuration(st.settings, "focus");
    const remaining = st.running && st.endAt ? Math.max(0, st.endAt - Date.now()) / 1000 : st.remainingMs / 1000;
    return Math.max(0, full - remaining);
  }, []);

  const handleCompletion = useCallback(() => {
    if (completingRef.current) return;
    completingRef.current = true;
    const st = useTimerStore.getState();
    const s = st.settings;

    if (st.segment === "focus") {
      const isStopwatch = s.mode === "stopwatch";
      const elapsed = isStopwatch ? focusElapsedSeconds() : segmentDuration(s, "focus");
      logSegment("focus", elapsed, !isStopwatch);
      if (s.playSound) soundEngine.playAlert(s.alertSound, s.alertVolume);

      if (!isStopwatch) {
        useMetaStore.getState().bumpStreak(todayKey());
        if (s.celebrate) fireConfetti();
        const total = todayFocusRef.current + elapsed;
        const linked = s.taskLink ? getLinkedTask() : null;
        if (s.showNotification) {
          notify("Focus session complete", `${fmtDuration(total)} focused today. Time for a break.`);
        }
        toast.success("Focus complete", {
          description: `${fmtDuration(total)} focused today${linked && !linked.done ? " — mark your task done?" : ""}`,
        });
        if (s.taskLink && linked && !linked.done) {
          window.dispatchEvent(new CustomEvent(TASK_PROMPT_EVENT));
        }
      }
    } else {
      logSegment("break", segmentDuration(s, st.segment), true);
      if (s.playSound) soundEngine.playAlert(s.alertSound, s.alertVolume);
      if (s.showNotification) notify("Break over", "Ready for the next focus session?");
    }

    const result = useTimerStore.getState().advanceAfterCompletion();
    completingRef.current = false;
    if (result.autoStart) {
      setTimeout(() => useTimerStore.getState().start(), 400);
    }
  }, [logSegment, focusElapsedSeconds]);

  // completion detection + periodic checkpointing while running
  useEffect(() => {
    if (!running) return;
    if (settings.mode !== "stopwatch" && endAt && endAt - Date.now() <= 0) {
      handleCompletion();
      return;
    }
    const cp = window.setInterval(() => useTimerStore.getState().checkpoint(), 5000);
    return () => window.clearInterval(cp);
  }, [running, endAt, settings.mode, tick, handleCompletion]);

  // pause on leave (tab hidden / page closed) — user chose "freeze remaining"
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") {
        const st = useTimerStore.getState();
        if (st.running) st.pause();
      }
    };
    const onUnload = () => {
      const st = useTimerStore.getState();
      if (st.running) st.pause();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onUnload);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onUnload);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, []);

  const start = useCallback(() => useTimerStore.getState().start(), []);
  const pause = useCallback(() => useTimerStore.getState().pause(), []);
  const toggle = useCallback(() => {
    const st = useTimerStore.getState();
    if (st.running) st.pause();
    else st.start();
  }, []);
  const resetCurrent = useCallback(() => useTimerStore.getState().resetCurrent(), []);
  const resetFullCycle = useCallback(() => {
    const st = useTimerStore.getState();
    if (st.segment === "focus") logSegment("focus", focusElapsedSeconds(), false);
    st.resetFullCycle();
  }, [logSegment, focusElapsedSeconds]);
  const endSession = useCallback(() => {
    const st = useTimerStore.getState();
    if (st.segment === "focus") logSegment("focus", focusElapsedSeconds(), false);
    st.resetFullCycle();
  }, [logSegment, focusElapsedSeconds]);
  const skip = useCallback(() => {
    const st = useTimerStore.getState();
    if (st.segment === "focus") return;
    // leave a break early → fresh focus; cycle position preserved (same as completing the break)
    useTimerStore.setState({
      segment: "focus",
      running: false,
      endAt: null,
      remainingMs: segmentDuration(st.settings, "focus") * 1000,
      stopwatchMs: 0,
      runStartedAt: null,
    });
  }, []);

  // display value derived from timestamps → no drift, even after interval throttling
  let displayMs: number;
  let progress: number;
  if (settings.mode === "stopwatch") {
    const live = stopwatchMs + (running && runStartedAt ? Date.now() - runStartedAt : 0);
    displayMs = live;
    progress = (live % 3600000) / 3600000;
  } else {
    const remaining = running && endAt ? Math.max(0, endAt - Date.now()) : remainingMs;
    displayMs = remaining;
    const dur = segmentDuration(settings, segment) * 1000;
    progress = dur > 0 ? 1 - remaining / dur : 0;
  }

  return {
    displayMs,
    running,
    progress: Math.min(1, Math.max(0, progress)),
    segment,
    start,
    pause,
    toggle,
    resetCurrent,
    resetFullCycle,
    endSession,
    skip,
    todayFocusSeconds,
  };
}

/** Convenience for the tasks panel: returns the linked task id setter. */
export function useLinkedTaskActions() {
  const setLinkedTask = useTasksStore((s) => s.setLinkedTask);
  return { setLinkedTask };
}
