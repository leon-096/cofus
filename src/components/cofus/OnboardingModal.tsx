"use client";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useMetaStore } from "@/lib/stores/meta";
import { useAppearanceStore } from "@/lib/stores/appearance";
import { getTheme } from "@/lib/themes";
import { useUiStore } from "@/lib/stores/ui";
import type { ThemeDef } from "@/lib/types";

const CHOICES = ["deep-forest", "ember-dusk", "charcoal-mint"];

export default function OnboardingModal({ theme }: { theme: ThemeDef }) {
  const setOnboarded = useMetaStore((s) => s.setOnboarded);
  const setDisplayName = useMetaStore((s) => s.setDisplayName);
  const displayName = useMetaStore((s) => s.displayName);
  const applyThemeToAll = useAppearanceStore((s) => s.applyThemeToAll);
  const setMode = useUiStore((s) => s.setMode);
  const [name, setName] = useState(displayName);
  const [picked, setPicked] = useState("deep-forest");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="cofus-glass w-full max-w-md rounded-3xl p-6 text-white">
        <div className="flex items-center gap-2">
          <span className="cofus-pulse inline-block h-3 w-3 rounded-full" style={{ background: theme.accent }} />
          <span className="text-lg font-semibold tracking-wide">Welcome to cofus</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-white/70">
          Your focus dashboard: a serious timer, tasks, live soundscapes, deep stats and 24 themes.
          Everything is free and stays on your device. Two quick things and you&rsquo;re in.
        </p>

        <label className="mt-5 block">
          <span className="text-xs font-semibold uppercase tracking-wider text-white/60">What should we call you? (optional)</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            aria-label="Display name"
            className="mt-2 w-full rounded-full bg-white/10 px-4 py-2.5 text-sm text-white/95 outline-none placeholder:text-white/40"
          />
        </label>

        <div className="mt-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-white/60">Pick a starting theme</span>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {CHOICES.map((id) => {
              const t = getTheme(id);
              return (
                <button
                  key={id}
                  onClick={() => setPicked(id)}
                  aria-pressed={picked === id}
                  className="text-left"
                >
                  <div
                    className="aspect-[16/10] w-full rounded-xl"
                    style={{
                      background: t.background,
                      boxShadow: picked === id ? `0 0 0 2px ${t.accent}` : "inset 0 0 0 1px rgba(255,255,255,0.14)",
                    }}
                  />
                  <div className={`mt-1 text-[11px] ${picked === id ? "text-white" : "text-white/60"}`}>{t.name}</div>
                </button>
              );
            })}
          </div>
        </div>

        <button
          onClick={() => {
            setDisplayName(name.trim());
            applyThemeToAll(picked);
            setOnboarded(true);
            setMode("focus");
          }}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold transition-transform hover:scale-[1.02] active:scale-[0.98]"
          style={{ background: theme.accent, color: "#0b0f14" }}
        >
          Start focusing <ArrowRight className="h-4 w-4" />
        </button>
        <p className="mt-3 text-center text-[11px] text-white/40">
          You can change the name and themes anytime in Settings.
        </p>
      </div>
    </div>
  );
}
