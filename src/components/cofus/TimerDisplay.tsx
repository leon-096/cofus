"use client";
import type { TimerFont, TimerStyle } from "@/lib/types";

export const FONT_VARS: Record<TimerFont, string> = {
  poppins: "var(--font-poppins)",
  inter: "var(--font-inter)",
  jetbrains: "var(--font-jetbrains)",
  playfair: "var(--font-playfair)",
  orbitron: "var(--font-orbitron)",
  dmsans: "var(--font-dmsans)",
};

export function fmtDisplay(ms: number, countUp: boolean): string {
  const total = countUp ? Math.floor(ms / 1000) : Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

// 5x7 dot-matrix glyphs
const GLYPHS: Record<string, string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ":": ["0", "1", "0", "0", "1", "0", "0"],
};

interface TimerDisplayProps {
  /** ms to display */
  displayMs: number;
  /** stopwatch counts up; countdowns count down */
  countUp: boolean;
  style: TimerStyle;
  font: TimerFont;
  showNumeric: boolean;
  progress: number;
  accent: string;
  running: boolean;
}

export default function TimerDisplay(props: TimerDisplayProps) {
  const { style } = props;
  if (style === "flip") return <FlipDisplay {...props} />;
  if (style === "progressbar") return <ProgressbarDisplay {...props} />;
  if (style === "gauge") return <GaugeDisplay {...props} />;
  if (style === "dotmatrix") return <DotMatrixDisplay {...props} />;
  if (style === "pie") return <PieDisplay {...props} />;
  return <DefaultDisplay {...props} />;
}

function digitsOf(displayMs: number, countUp: boolean): string {
  return fmtDisplay(displayMs, countUp);
}

function NumericText({
  displayMs, countUp, font, size = "text-[clamp(4rem,15vw,9.5rem)]",
}: {
  displayMs: number; countUp: boolean; font: TimerFont; size?: string;
}) {
  return (
    <div
      className={`${size} font-light leading-none tracking-tight text-white/95 tabular-nums select-none`}
      style={{ fontFamily: FONT_VARS[font] }}
    >
      {digitsOf(displayMs, countUp)}
    </div>
  );
}

function DefaultDisplay({ displayMs, countUp, font }: TimerDisplayProps) {
  return <NumericText displayMs={displayMs} countUp={countUp} font={font} />;
}

function FlipDisplay({ displayMs, countUp, font, accent }: TimerDisplayProps) {
  const text = digitsOf(displayMs, countUp);
  return (
    <div className="flex items-center gap-1.5 select-none" style={{ fontFamily: FONT_VARS[font] }}>
      {text.split("").map((ch, i) => {
        const key = `${i}-${ch}`;
        if (ch === ":") {
          return (
            <div key={i} className="flex flex-col justify-center gap-3 px-0.5 pb-3">
              <span className="h-2 w-2 rounded-full" style={{ background: accent }} />
              <span className="h-2 w-2 rounded-full" style={{ background: accent }} />
            </div>
          );
        }
        return (
          <div key={i} className="cofus-flip-card">
            <div
              key={key}
              className="cofus-flip-digit flex h-[clamp(3.8rem,12vw,7rem)] w-[clamp(2.6rem,8vw,4.6rem)] items-center justify-center rounded-xl text-[clamp(3rem,9.5vw,5.6rem)] font-medium text-white/95"
              style={{
                fontFamily: FONT_VARS[font],
                background: "rgba(0,0,0,0.35)",
                border: "1px solid rgba(255,255,255,0.12)",
              }}
            >
              {ch}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ProgressbarDisplay({ displayMs, countUp, font, showNumeric, progress, accent }: TimerDisplayProps) {
  return (
    <div className="w-[min(78vw,640px)] select-none">
      {showNumeric && (
        <div className="mb-4 text-center">
          <NumericText displayMs={displayMs} countUp={countUp} font={font} size="text-[clamp(2.6rem,8vw,4.8rem)]" />
        </div>
      )}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
        <div
          className="h-full rounded-full transition-[width] duration-500 ease-linear"
          style={{ width: `${Math.round(progress * 100)}%`, background: accent }}
        />
      </div>
    </div>
  );
}

function GaugeDisplay({ displayMs, countUp, font, showNumeric, progress, accent }: TimerDisplayProps) {
  const R = 84;
  const CIRC = 2 * Math.PI * R;
  const arc = 0.75; // three quarters of a circle
  return (
    <div className="relative select-none" style={{ width: "min(72vw, 380px)", aspectRatio: "1" }}>
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-[135deg]">
        <circle
          cx="100" cy="100" r={R}
          fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${CIRC * arc} ${CIRC}`}
        />
        <circle
          cx="100" cy="100" r={R}
          fill="none" stroke={accent} strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${CIRC * arc * Math.min(1, progress)} ${CIRC}`}
        />
      </svg>
      {showNumeric && (
        <div className="absolute inset-0 flex items-center justify-center">
          <NumericText displayMs={displayMs} countUp={countUp} font={font} size="text-[clamp(2.2rem,7vw,3.8rem)]" />
        </div>
      )}
    </div>
  );
}

function DotMatrixDisplay({ displayMs, countUp, font, showNumeric, accent }: TimerDisplayProps) {
  const text = digitsOf(displayMs, countUp);
  return (
    <div className="select-none" style={{ color: accent, fontFamily: FONT_VARS[font] }}>
      {showNumeric && (
        <div className="mb-4 text-center text-sm uppercase tracking-[0.3em] text-white/60">dot matrix</div>
      )}
      <div className="flex items-center gap-2">
        {text.split("").map((ch, ci) => (
          <div key={ci} className="flex flex-col gap-[3px]">
            {(GLYPHS[ch] ?? GLYPHS["0"]).map((row, ri) => (
              <div key={ri} className="flex gap-[3px]">
                {row.split("").map((cell, xi) => (
                  <span key={xi} className={`cofus-dot ${cell === "1" ? "on" : ""}`} />
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function PieDisplay({ displayMs, countUp, font, showNumeric, progress, accent }: TimerDisplayProps) {
  const deg = Math.round(progress * 360);
  return (
    <div className="relative select-none" style={{ width: "min(72vw, 380px)", aspectRatio: "1" }}>
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: `conic-gradient(${accent} ${deg}deg, rgba(255,255,255,0.14) ${deg}deg 360deg)`,
        }}
      />
      <div
        className="absolute rounded-full"
        style={{
          inset: "14%",
          background: "rgba(8,12,16,0.72)",
          backdropFilter: "blur(6px)",
        }}
      />
      {showNumeric && (
        <div className="absolute inset-0 flex items-center justify-center">
          <NumericText displayMs={displayMs} countUp={countUp} font={font} size="text-[clamp(2rem,6.5vw,3.6rem)]" />
        </div>
      )}
    </div>
  );
}
