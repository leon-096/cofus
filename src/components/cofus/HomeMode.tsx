"use client";
import { useClock } from "@/hooks/useClock";
import { useGreeting } from "@/hooks/useGreeting";
import { useUiStore } from "@/lib/stores/ui";
import { FONT_VARS } from "./TimerDisplay";
import type { ThemeDef } from "@/lib/types";

export default function HomeMode({ theme }: { theme: ThemeDef }) {
  const now = useClock();
  const greeting = useGreeting();
  const clock24h = useUiStore((s) => s.prefs.clock24h);
  const clockSeconds = useUiStore((s) => s.prefs.clockSeconds);
  const clockFont = useUiStore((s) => s.prefs.clockFont);
  void theme;

  let time: string;
  if (clock24h) {
    const h = String(now.getHours()).padStart(2, "0");
    const m = String(now.getMinutes()).padStart(2, "0");
    time = clockSeconds ? `${h}:${m}:${String(now.getSeconds()).padStart(2, "0")}` : `${h}:${m}`;
  } else {
    const h12 = now.getHours() % 12 || 12;
    const m = String(now.getMinutes()).padStart(2, "0");
    const ampm = now.getHours() >= 12 ? "PM" : "AM";
    time = clockSeconds ? `${h12}:${m}:${String(now.getSeconds()).padStart(2, "0")} ${ampm}` : `${h12}:${m} ${ampm}`;
  }

  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-6 px-4 pb-28 text-center">
      <p className="text-lg text-white/80 sm:text-2xl">{greeting}</p>
      <div
        className="text-[clamp(3.6rem,13vw,8.5rem)] font-light leading-none tracking-tight text-white/95 tabular-nums select-none"
        style={{ fontFamily: FONT_VARS[clockFont] }}
        aria-label={`Current time ${time}`}
      >
        {time}
      </div>
    </section>
  );
}
