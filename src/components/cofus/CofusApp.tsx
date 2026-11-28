"use client";
import { useEffect } from "react";
import { useUiStore } from "@/lib/stores/ui";
import { useMetaStore } from "@/lib/stores/meta";
import { useAppearanceStore, themeIdForMode } from "@/lib/stores/appearance";
import { useKeyboardShortcuts } from "@/hooks/useKeyboard";
import { useAutoBackup } from "@/hooks/useBackup";
import { useWakeLock } from "@/hooks/useWakeLock";
import { useHasMounted } from "@/hooks/useClock";
import { useThemeRandomizer } from "@/hooks/useQuote";
import { getTheme } from "@/lib/themes";
import ThemeBackground from "./ThemeBackground";
import TopBar from "./TopBar";
import HomeMode from "./HomeMode";
import FocusMode from "./FocusMode";
import AmbientMode from "./AmbientMode";
import BottomDock from "./BottomDock";
import ModePill from "./ModePill";
import SettingsDrawer from "./SettingsDrawer";
import OnboardingModal from "./OnboardingModal";
import CheatSheetModal from "./CheatSheetModal";
import type { DashboardMode } from "@/lib/types";

export default function CofusApp() {
  const mounted = useHasMounted();
  const mode = useUiStore((s) => s.mode);
  const setMode = useUiStore((s) => s.setMode);
  const prefs = useUiStore((s) => s.prefs);
  const clearHidden = useUiStore((s) => s.clearModeHidden);
  const appearance = useAppearanceStore();
  const onboarded = useMetaStore((s) => s.onboarded);

  useKeyboardShortcuts();
  useAutoBackup();
  useThemeRandomizer();
  useWakeLock(prefs.preventSleep);

  // cross-component mode switching (keyboard shortcuts dispatch this event)
  useEffect(() => {
    const onSetMode = (e: Event) => {
      const m = (e as CustomEvent<DashboardMode>).detail;
      if (m === "home" || m === "focus" || m === "ambient") setMode(m);
    };
    window.addEventListener("cofus:set-mode", onSetMode);
    return () => window.removeEventListener("cofus:set-mode", onSetMode);
  }, [setMode]);

  // register the offline service worker (network-first, never blocks updates)
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const id = window.setTimeout(() => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // offline support is best-effort
      });
    }, 1500);
    return () => window.clearTimeout(id);
  }, []);

  // clear mode: hide UI when the mouse leaves the window
  useEffect(() => {
    if (!prefs.clearMode) {
      useUiStore.getState().setClearModeHidden(false);
      return;
    }
    const show = () => useUiStore.getState().setClearModeHidden(false);
    const hide = () => useUiStore.getState().setClearModeHidden(true);
    const onMouseOut = (e: MouseEvent) => {
      if (!e.relatedTarget && !e.currentTarget) return;
      if (e.relatedTarget === null) hide();
    };
    const onMouseLeave = () => hide();
    document.addEventListener("mousemove", show);
    document.documentElement.addEventListener("mouseleave", onMouseLeave);
    document.addEventListener("mouseout", onMouseOut as EventListener);
    return () => {
      document.removeEventListener("mousemove", show);
      document.documentElement.removeEventListener("mouseleave", onMouseLeave);
      document.removeEventListener("mouseout", onMouseOut as EventListener);
    };
  }, [prefs.clearMode]);

  const themeId = mounted ? themeIdForMode(appearance, mode) : "deep-forest";
  const theme = getTheme(themeId);

  return (
    <div
      className={`relative min-h-screen w-full overflow-hidden ${prefs.clearMode && clearHidden ? "cofus-clear-hidden" : ""}`}
      style={
        {
          "--cofus-panel": theme.panel,
          "--cofus-panel-border": theme.panelBorder,
          "--cofus-accent": theme.accent,
          "--cofus-text-shadow": theme.textShadow ?? "0 1px 12px rgba(0,0,0,0.45)",
        } as React.CSSProperties
      }
    >
      <ThemeBackground themeId={themeId} animated={!prefs.disableAnimatedThemes} />

      {!mounted ? (
        <div className="relative z-10 flex min-h-screen items-center justify-center">
          <div className="flex items-center gap-2 text-white/90">
            <span className="cofus-pulse inline-block h-3 w-3 rounded-full" style={{ background: theme.accent }} />
            <span className="text-lg font-medium tracking-wide">cofus</span>
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex min-h-screen flex-col cofus-text-shadow">
          <TopBar theme={theme} mode={mode} />

          <main className="flex flex-1 flex-col">
            {mode === "home" && <HomeMode theme={theme} />}
            {mode === "focus" && <FocusMode theme={theme} />}
            {mode === "ambient" && <AmbientMode theme={theme} />}
          </main>

          <BottomDock theme={theme} />
          <ModePill theme={theme} />

          <SettingsDrawer theme={theme} />
          {!onboarded && <OnboardingModal theme={theme} />}
          <CheatSheetModal />
        </div>
      )}
    </div>
  );
}
