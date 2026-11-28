"use client";
import { useEffect } from "react";
import { useMetaStore } from "@/lib/stores/meta";
import { useTimerStore, DEFAULT_SETTINGS } from "@/lib/stores/timer";
import { useUiStore, DEFAULT_UI } from "@/lib/stores/ui";
import { useTasksStore } from "@/lib/stores/tasks";
import { useNotesStore } from "@/lib/stores/notes";
import { useAppearanceStore } from "@/lib/stores/appearance";
import { DEFAULT_THEME_ID } from "@/lib/themes";
import { getAllEvents, clearEvents, invalidateCache, addEvent } from "@/lib/idb";
import { todayKey } from "@/lib/stats";
import { toast } from "sonner";
import type { BackupFile, StatEvent } from "@/lib/types";

/** Collect everything Cofus knows into one portable JSON object. */
export async function buildBackup(): Promise<BackupFile> {
  const events = await getAllEvents();
  const timer = useTimerStore.getState();
  const ui = useUiStore.getState();
  const tasks = useTasksStore.getState();
  const notes = useNotesStore.getState();
  const appearance = useAppearanceStore.getState();
  const meta = useMetaStore.getState();

  return {
    app: "cofus",
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      timer: timer.settings,
      ui: ui.prefs,
      tasks: tasks.tasks,
      notes: notes.notes,
      appearance: {
        themeHome: appearance.themeHome,
        themeFocus: appearance.themeFocus,
        themeAmbient: appearance.themeAmbient,
        customBg: appearance.customBg,
        customBgMode: appearance.customBgMode,
        videoFavorites: appearance.videoFavorites,
        appliedVideo: appearance.appliedVideo,
      },
      streaks: meta.streaks,
      meta: {
        displayName: meta.displayName,
        onboarded: meta.onboarded,
        lastAutoBackupDay: meta.lastAutoBackupDay,
        soundVolumes: meta.soundVolumes,
      },
      events,
    },
  };
}

export function downloadJson(obj: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function exportBackup(): Promise<void> {
  const backup = await buildBackup();
  downloadJson(backup, `cofus-backup-${todayKey()}.json`);
  toast.success("Backup exported", { description: "Keep the JSON file somewhere safe." });
}

export async function importBackup(file: File): Promise<boolean> {
  try {
    const text = await file.text();
    const parsed = JSON.parse(text) as BackupFile;
    if (parsed?.app !== "cofus" || !parsed?.data) {
      toast.error("Not a Cofus backup", { description: "That file does not look like a Cofus export." });
      return false;
    }
    const d = parsed.data;
    useTimerStore.getState().updateSettings(d.timer);
    useUiStore.getState().updatePrefs(d.ui);
    useTasksStore.getState().replaceAll(Array.isArray(d.tasks) ? d.tasks : []);
    useNotesStore.getState().replaceAll(Array.isArray(d.notes) ? d.notes : []);
    useAppearanceStore.getState().replaceAll(d.appearance ?? {});
    if (d.streaks) useMetaStore.getState().replaceAll({ streaks: d.streaks });
    if (d.meta) {
      useMetaStore.getState().replaceAll({
        displayName: typeof d.meta.displayName === "string" ? d.meta.displayName : undefined,
        onboarded: typeof d.meta.onboarded === "boolean" ? d.meta.onboarded : undefined,
        lastAutoBackupDay: typeof d.meta.lastAutoBackupDay === "string" ? d.meta.lastAutoBackupDay : undefined,
      });
    }
    if (Array.isArray(d.events)) {
      await clearEvents();
      invalidateCache();
      for (const ev of d.events as StatEvent[]) {
        await addEvent(ev);
      }
    }
    toast.success("Backup restored", { description: "Reloading to apply everything cleanly." });
    return true;
  } catch {
    toast.error("Import failed", { description: "The file could not be read as a Cofus backup." });
    return false;
  }
}

export async function wipeEverything(): Promise<void> {
  const timer = useTimerStore.getState();
  timer.updateSettings(DEFAULT_SETTINGS);
  timer.resetFullCycle();
  useTimerStore.setState({ label: "", recentLabels: [] });
  await clearEvents();
  invalidateCache();
  useTasksStore.getState().replaceAll([]);
  useNotesStore.getState().replaceAll([]);
  useMetaStore.getState().replaceAll({
    streaks: { length: 0, longest: 0, lastDay: null },
    displayName: "",
    onboarded: false,
    lastAutoBackupDay: null,
    soundVolumes: {},
    installPromptSeen: false,
  });
  useUiStore.getState().updatePrefs(DEFAULT_UI);
  useUiStore.getState().setPanel(null);
  useAppearanceStore.getState().replaceAll({
    themeHome: DEFAULT_THEME_ID,
    themeFocus: DEFAULT_THEME_ID,
    themeAmbient: DEFAULT_THEME_ID,
    customBg: null,
    customBgMode: null,
    videoFavorites: [],
    appliedVideo: null,
  });
}

/** Auto-backup: once a week, on Sundays, download a fresh backup silently. */
export function useAutoBackup(): void {
  useEffect(() => {
    const check = () => {
      const meta = useMetaStore.getState();
      const now = new Date();
      const day = todayKey();
      const isSunday = now.getDay() === 0;
      if (isSunday && meta.lastAutoBackupDay !== day) {
        meta.setLastAutoBackupDay(day);
        void buildBackup().then((backup) => {
          downloadJson(backup, `cofus-backup-${day}.json`);
          toast("Weekly backup downloaded", {
            description: "Cofus saves a full backup every Sunday. Find it in your Downloads folder.",
          });
        });
      }
    };
    check();
    const id = window.setInterval(check, 60 * 60 * 1000);
    return () => window.clearInterval(id);
  }, []);
}
