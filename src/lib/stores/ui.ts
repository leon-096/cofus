"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { DashboardMode, UiPrefs } from "@/lib/types";
import { persistStorage, COFUS_KEYS } from "./persist";

export const DEFAULT_UI: UiPrefs = {
  clock24h: false,
  clockSeconds: false,
  clockFont: "poppins",
  showQuotesHome: true,
  showQuotesFocus: true,
  quoteCategory: "all",
  dailyGoalMinutes: 240,
  disableAnimatedThemes: false,
  clearMode: false,
  preventSleep: false,
  themeRandomizer: "off",
  defaultSettingsTab: "recently",
};

export type PanelId = "tasks" | "sounds" | "notes" | null;

interface UiState {
  prefs: UiPrefs;
  /** current dashboard mode — persisted so Cofus reopens where you left it */
  mode: DashboardMode;
  // transient — never persisted
  panel: PanelId;
  settingsOpen: boolean;
  settingsTab: string;
  lastSettingsTab: string;
  cheatSheetOpen: boolean;
  clearModeHidden: boolean;

  updatePrefs: (patch: Partial<UiPrefs>) => void;
  setMode: (m: DashboardMode) => void;
  setPanel: (p: PanelId) => void;
  togglePanel: (p: Exclude<PanelId, null>) => void;
  openSettings: (tab?: string) => void;
  closeSettings: () => void;
  setSettingsTab: (tab: string) => void;
  setCheatSheetOpen: (v: boolean) => void;
  setClearModeHidden: (v: boolean) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      prefs: DEFAULT_UI,
      mode: "focus",
      panel: null,
      settingsOpen: false,
      settingsTab: "themes",
      lastSettingsTab: "themes",
      cheatSheetOpen: false,
      clearModeHidden: false,

      updatePrefs: (patch) => set((st) => ({ prefs: { ...st.prefs, ...patch } })),
      setMode: (m) => set({ mode: m }),
      setPanel: (p) => set({ panel: p }),
      togglePanel: (p) => set((st) => ({ panel: st.panel === p ? null : p })),
      openSettings: (tab) =>
        set((st) => ({
          settingsOpen: true,
          settingsTab: tab ?? (st.prefs.defaultSettingsTab === "recently" ? st.lastSettingsTab : st.prefs.defaultSettingsTab),
          lastSettingsTab: tab ?? (st.prefs.defaultSettingsTab === "recently" ? st.lastSettingsTab : st.prefs.defaultSettingsTab),
        })),
      closeSettings: () => set({ settingsOpen: false }),
      setSettingsTab: (tab) => set({ settingsTab: tab, lastSettingsTab: tab }),
      setCheatSheetOpen: (v) => set({ cheatSheetOpen: v }),
      setClearModeHidden: (v) => set({ clearModeHidden: v }),
    }),
    {
      name: COFUS_KEYS.ui,
      storage: persistStorage,
      partialize: (st) => ({ prefs: st.prefs, mode: st.mode }),
    },
  ),
);
