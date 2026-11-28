"use client";
import { useDailyQuote } from "@/hooks/useQuote";
import { useUiStore } from "@/lib/stores/ui";
import type { ThemeDef, DashboardMode } from "@/lib/types";

export default function TopBar({ theme, mode }: { theme: ThemeDef; mode: DashboardMode }) {
  const quote = useDailyQuote();
  const showQuotesHome = useUiStore((s) => s.prefs.showQuotesHome);
  const showQuotesFocus = useUiStore((s) => s.prefs.showQuotesFocus);

  const showQuote =
    quote !== null &&
    ((mode === "home" && showQuotesHome) || (mode === "focus" && showQuotesFocus));

  return (
    <header className="flex items-start justify-between p-5 sm:p-6">
      <div className="flex items-center gap-2 select-none" aria-label="Cofus">
        <span className="cofus-pulse inline-block h-2.5 w-2.5 rounded-full" style={{ background: theme.accent }} />
        <span className="text-xl font-semibold tracking-wide text-white/95">cofus</span>
      </div>
      {showQuote && (
        <blockquote className="max-w-[46%] text-right text-sm text-white/80 sm:text-base">
          &ldquo;{quote!.content}&rdquo;
          {quote!.author && <span className="text-white/55"> — {quote!.author}</span>}
        </blockquote>
      )}
    </header>
  );
}
