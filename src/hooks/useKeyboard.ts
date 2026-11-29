"use client";
import { useEffect } from "react";
import { useUiStore } from "@/lib/stores/ui";
import { useTimerStore } from "@/lib/stores/timer";
import { useFullscreen } from "./useWakeLock";

const EDITABLE = new Set(["INPUT", "TEXTAREA", "SELECT"]);

/** Global keyboard shortcuts (user picked the full set). */
export function useKeyboardShortcuts(): void {
  const { toggle } = useFullscreen();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (EDITABLE.has(target.tagName) || target.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const ui = useUiStore.getState();
      const timer = useTimerStore.getState();

      switch (e.key) {
        case " ":
          e.preventDefault();
          if (timer.running) timer.pause();
          else timer.start();
          break;
        case "r":
        case "R":
          ui.openSettings("timer");
          break;
        case "f":
        case "F":
          toggle();
          break;
        case "1":
          ui.setPanel(null);
          window.dispatchEvent(new CustomEvent("cofus:set-mode", { detail: "home" }));
          break;
        case "2":
          ui.setPanel(null);
          window.dispatchEvent(new CustomEvent("cofus:set-mode", { detail: "focus" }));
          break;
        case "3":
          ui.setPanel(null);
          window.dispatchEvent(new CustomEvent("cofus:set-mode", { detail: "ambient" }));
          break;
        case "t":
        case "T":
          ui.togglePanel("tasks");
          break;
        case "s":
        case "S":
          ui.togglePanel("sounds");
          break;
        case "n":
        case "N":
          ui.togglePanel("notes");
          break;
        case "?":
          ui.setCheatSheetOpen(true);
          break;
        case "Escape":
          if (ui.cheatSheetOpen) ui.setCheatSheetOpen(false);
          else if (ui.panel) ui.setPanel(null);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);
}
