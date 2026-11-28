"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { StreakState } from "@/lib/types";
import { persistStorage, COFUS_KEYS } from "./persist";

interface MetaState {
  onboarded: boolean;
  displayName: string;
  streaks: StreakState;
  lastAutoBackupDay: string | null;
  /** per-soundscape volume, persists across sessions */
  soundVolumes: Record<string, number>;
  installPromptSeen: boolean;

  setOnboarded: (v: boolean) => void;
  setDisplayName: (name: string) => void;
  bumpStreak: (day: string) => void;
  setLastAutoBackupDay: (day: string) => void;
  setSoundVolume: (id: string, v: number) => void;
  setInstallPromptSeen: (v: boolean) => void;
  replaceAll: (s: {
    onboarded?: boolean;
    displayName?: string;
    streaks?: StreakState;
    lastAutoBackupDay?: string | null;
    soundVolumes?: Record<string, number>;
    installPromptSeen?: boolean;
  }) => void;
}

export const useMetaStore = create<MetaState>()(
  persist(
    (set) => ({
      onboarded: false,
      displayName: "",
      streaks: { length: 0, longest: 0, lastDay: null },
      lastAutoBackupDay: null,
      soundVolumes: {},
      installPromptSeen: false,

      setOnboarded: (v) => set({ onboarded: v }),
      setDisplayName: (name) => set({ displayName: name.slice(0, 40) }),
      bumpStreak: (day) =>
        set((st) => {
          if (st.streaks.lastDay === day) return st;
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;
          const length = st.streaks.lastDay === yKey ? st.streaks.length + 1 : 1;
          return { streaks: { length, longest: Math.max(st.streaks.longest, length), lastDay: day } };
        }),
      setLastAutoBackupDay: (day) => set({ lastAutoBackupDay: day }),
      setSoundVolume: (id, v) => set((st) => ({ soundVolumes: { ...st.soundVolumes, [id]: v } })),
      setInstallPromptSeen: (v) => set({ installPromptSeen: v }),
      replaceAll: (s) => set(s),
    }),
    { name: COFUS_KEYS.meta, storage: persistStorage },
  ),
);
