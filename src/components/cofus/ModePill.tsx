"use client";
import { Flame, House, Target, Cloud, Settings, Maximize, Minimize } from "lucide-react";
import { useUiStore } from "@/lib/stores/ui";
import { useMetaStore } from "@/lib/stores/meta";
import { useTimerStore } from "@/lib/stores/timer";
import { useFullscreen } from "@/hooks/useWakeLock";
import type { ThemeDef } from "@/lib/types";

export default function ModePill({ theme }: { theme: ThemeDef }) {
  const mode = useUiStore((s) => s.mode);
  const setMode = useUiStore((s) => s.setMode);
  const openSettings = useUiStore((s) => s.openSettings);
  const streaks = useMetaStore((s) => s.streaks);
  const showStreaks = useTimerStore((s) => s.settings.showStreaks);
  const { isFullscreen, toggle } = useFullscreen();

  const modes = [
    { id: "ambient" as const, icon: Cloud, label: "Ambient mode" },
    { id: "home" as const, icon: House, label: "Home mode" },
    { id: "focus" as const, icon: Target, label: "Focus mode" },
  ];

  return (
    <div className="fixed bottom-5 right-5 z-40 flex items-center gap-1.5">
      <div className="cofus-glass flex items-center gap-1.5 rounded-full px-2 py-1.5">
        {showStreaks && (
          <>
            <div
              className="flex items-center gap-1 rounded-full px-2 py-1 text-sm font-semibold"
              title={`Current streak: ${streaks.length} day${streaks.length === 1 ? "" : "s"} · Longest: ${streaks.longest}`}
            >
              <Flame className="h-4 w-4" style={{ color: theme.accent }} />
              <span className="text-white/95">{streaks.length}</span>
            </div>
            <span className="h-5 w-px bg-white/15" />
          </>
        )}
        {modes.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setMode(id)}
            aria-label={label}
            aria-pressed={mode === id}
            title={label}
            className="flex h-9 w-9 items-center justify-center rounded-full transition-colors"
            style={mode === id ? { background: theme.accent, color: "#0b0f14" } : { color: "rgba(255,255,255,0.75)" }}
          >
            <Icon className="h-4.5 w-4.5" />
          </button>
        ))}
        <span className="h-5 w-px bg-white/15" />
        <button
          onClick={() => openSettings()}
          aria-label="Settings"
          title="Settings"
          className="flex h-9 w-9 items-center justify-center rounded-full text-white/75 hover:text-white"
        >
          <Settings className="h-4.5 w-4.5" />
        </button>
        <button
          onClick={toggle}
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
          className="flex h-9 w-9 items-center justify-center rounded-full text-white/75 hover:text-white"
        >
          {isFullscreen ? <Minimize className="h-4.5 w-4.5" /> : <Maximize className="h-4.5 w-4.5" />}
        </button>
      </div>
    </div>
  );
}
