"use client";
import { useEffect, useState } from "react";
import { useUiStore } from "@/lib/stores/ui";
import { useAppearanceStore } from "@/lib/stores/appearance";
import { THEMES } from "@/lib/themes";
import { quoteForDay } from "@/lib/quotes";
import { todayKey } from "@/lib/stats";
import type { Quote } from "@/lib/types";

/** Daily quote: deterministic per local day, respects the category filter. */
export function useDailyQuote(): Quote | null {
  const category = useUiStore((s) => s.prefs.quoteCategory);
  const [quote, setQuote] = useState<Quote | null>(null);

  useEffect(() => {
    const refresh = () => setQuote(quoteForDay(todayKey(), category));
    refresh();
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, 60_000);
    return () => window.clearInterval(id);
  }, [category]);

  return quote;
}

/**
 * Theme randomizer (Extras): if enabled, pick a random theme on every load,
 * within the configured scope, and apply it to all modes.
 */
export function useThemeRandomizer(): void {
  const randomizer = useUiStore((s) => s.prefs.themeRandomizer);
  const applyThemeToAll = useAppearanceStore((s) => s.applyThemeToAll);

  useEffect(() => {
    if (randomizer === "off") return;
    const pool = randomizer === "all" ? THEMES : THEMES.filter((t) => t.category === randomizer);
    if (!pool.length) return;
    applyThemeToAll(pool[Math.floor(Math.random() * pool.length)].id);
  }, [randomizer, applyThemeToAll]);
}
