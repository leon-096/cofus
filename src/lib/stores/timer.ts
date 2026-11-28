"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SegmentKind, TimerMode, TimerSettings } from "@/lib/types";
import { persistStorage, COFUS_KEYS } from "./persist";

export const DEFAULT_SETTINGS: TimerSettings = {
  mode: "pomodoro",
  pomodoroFocus: 25 * 60,
  pomodoroShort: 5 * 60,
  pomodoroLong: 10 * 60,
  countdownDuration: 20 * 60,
  animedoroFocus: 40 * 60,
  animedoroBreak: 10 * 60,
  focus52: 52 * 60,
  break17: 17 * 60,
  roundCount: 4,
  autoStartBreaks: true,
  autoStartFocus: false,
  playSound: true,
  alertSound: "sparkle",
  alertVolume: 0.75,
  celebrate: true,
  showNotification: false,
  showStreaks: true,
  timerStyle: "default",
  showNumericTimer: true,
  timerFont: "poppins",
  clockFont: "poppins",
  taskLink: false,
};

export interface TimerState {
  settings: TimerSettings;
  segment: SegmentKind;
  running: boolean;
  /** epoch ms finish line — valid only while running */
  endAt: number | null;
  /** authoritative remaining while paused (countdown modes) */
  remainingMs: number;
  /** accumulated count-up time for stopwatch */
  stopwatchMs: number;
  focusDoneInCycle: number;
  label: string;
  recentLabels: string[];
  /** epoch ms the current run started */
  runStartedAt: number | null;

  updateSettings: (patch: Partial<TimerSettings>) => void;
  setSegment: (s: SegmentKind) => void;
  setMode: (m: TimerMode) => void;
  start: () => void;
  pause: () => void;
  setLabel: (l: string) => void;
  /** while running, snapshot remainingMs (engine calls this ~every 5s) */
  checkpoint: () => void;
  resetCurrent: () => void;
  resetFullCycle: () => void;
  /** advance the cycle state machine after a completion */
  advanceAfterCompletion: () => { kind: SegmentKind; autoStart: boolean; longBreak: boolean };
  forceRemaining: (ms: number) => void;
}

export function segmentDuration(settings: TimerSettings, segment: SegmentKind): number {
  switch (settings.mode) {
    case "pomodoro":
      return segment === "focus" ? settings.pomodoroFocus : segment === "shortBreak" ? settings.pomodoroShort : settings.pomodoroLong;
    case "animedoro":
      return segment === "focus" ? settings.animedoroFocus : segment === "shortBreak" ? settings.animedoroBreak : settings.pomodoroLong;
    case "52-17":
      return segment === "focus" ? settings.focus52 : segment === "shortBreak" ? settings.break17 : settings.pomodoroLong;
    case "countdown":
      return settings.countdownDuration;
    case "stopwatch":
      return 0;
  }
}

export const useTimerStore = create<TimerState>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_SETTINGS,
      segment: "focus",
      running: false,
      endAt: null,
      remainingMs: DEFAULT_SETTINGS.pomodoroFocus * 1000,
      stopwatchMs: 0,
      focusDoneInCycle: 0,
      label: "",
      recentLabels: [],
      runStartedAt: null,

      updateSettings: (patch) => {
        set((st) => {
          const settings = { ...st.settings, ...patch };
          const fresh = !st.running;
          const dur = segmentDuration(settings, st.segment) * 1000;
          return {
            settings,
            remainingMs: fresh && dur > 0 ? dur : st.remainingMs,
          };
        });
      },

      setSegment: (s) => {
        const { settings, running } = get();
        if (running) return;
        const dur = segmentDuration(settings, s);
        set({ segment: s, remainingMs: dur * 1000, endAt: null });
      },

      setMode: (m) => {
        const { settings } = get();
        if (m === settings.mode) return;
        const settings2 = { ...settings, mode: m };
        const dur = segmentDuration(settings2, "focus");
        set({
          settings: settings2,
          segment: "focus",
          running: false,
          endAt: null,
          remainingMs: m === "stopwatch" ? 0 : dur * 1000,
          stopwatchMs: 0,
          focusDoneInCycle: 0,
          runStartedAt: null,
        });
      },

      start: () => {
        const { remainingMs, stopwatchMs, segment, settings } = get();
        const now = Date.now();
        if (settings.mode === "stopwatch") {
          set({ running: true, endAt: now, runStartedAt: now, stopwatchMs });
        } else {
          const rem = remainingMs > 0 ? remainingMs : segmentDuration(settings, segment) * 1000;
          set({ running: true, endAt: now + rem, remainingMs: rem, runStartedAt: now });
        }
      },

      pause: () => {
        const st = get();
        if (!st.running) return;
        const now = Date.now();
        if (st.settings.mode === "stopwatch") {
          const banked = st.stopwatchMs + (st.runStartedAt ? now - st.runStartedAt : 0);
          set({ running: false, endAt: null, stopwatchMs: banked, runStartedAt: null });
        } else {
          const rem = st.endAt ? Math.max(0, st.endAt - now) : st.remainingMs;
          set({ running: false, endAt: null, remainingMs: rem, runStartedAt: null });
        }
      },

      setLabel: (l) => {
        const trimmed = l.trim().slice(0, 120);
        set((st) => ({
          label: trimmed,
          recentLabels: trimmed
            ? [trimmed, ...st.recentLabels.filter((x) => x !== trimmed)].slice(0, 8)
            : st.recentLabels,
        }));
      },

      checkpoint: () => {
        const st = get();
        if (!st.running || !st.endAt || st.settings.mode === "stopwatch") return;
        set({ remainingMs: Math.max(0, st.endAt - Date.now()) });
      },

      resetCurrent: () => {
        const { settings, segment } = get();
        const dur = segmentDuration(settings, segment);
        set({
          running: false,
          endAt: null,
          remainingMs: dur * 1000,
          stopwatchMs: 0,
          runStartedAt: null,
        });
      },

      resetFullCycle: () => {
        const dur = segmentDuration(get().settings, "focus");
        set({
          segment: "focus",
          running: false,
          endAt: null,
          remainingMs: dur * 1000,
          stopwatchMs: 0,
          focusDoneInCycle: 0,
          runStartedAt: null,
        });
      },

      advanceAfterCompletion: () => {
        const st = get();
        const s = st.settings;
        if (s.mode === "countdown" || s.mode === "stopwatch") {
          set({ running: false, endAt: null, remainingMs: 0, stopwatchMs: 0, runStartedAt: null });
          return { kind: st.segment, autoStart: false, longBreak: false };
        }
        if (st.segment === "focus") {
          const done = st.focusDoneInCycle + 1;
          const longBreak = done >= Math.max(2, s.roundCount);
          const next: SegmentKind = longBreak ? "longBreak" : "shortBreak";
          set({
            segment: next,
            running: false,
            endAt: null,
            remainingMs: segmentDuration(s, next) * 1000,
            focusDoneInCycle: longBreak ? 0 : done,
            runStartedAt: null,
          });
          return { kind: next, autoStart: s.autoStartBreaks, longBreak };
        }
        set({
          segment: "focus",
          running: false,
          endAt: null,
          remainingMs: segmentDuration(s, "focus") * 1000,
          runStartedAt: null,
        });
        return { kind: "focus", autoStart: s.autoStartFocus, longBreak: false };
      },

      forceRemaining: (ms) => set({ remainingMs: Math.max(0, ms) }),
    }),
    {
      name: COFUS_KEYS.timer,
      storage: persistStorage,
      // never persist a "running" state: on reload the timer is always paused
      partialize: (st) => ({ ...st, running: false, endAt: null, runStartedAt: null }),
    },
  ),
);
