// ─── Cofus · shared types ──────────────────────────────────────────────────────────────

export type DashboardMode = "home" | "focus" | "ambient";

export type TimerMode = "pomodoro" | "countdown" | "stopwatch" | "animedoro" | "52-17" | "ultradian";

export type SegmentKind = "focus" | "shortBreak" | "longBreak";

export type TimerStyle = "default" | "flip" | "progressbar" | "gauge" | "dotmatrix" | "pie";

export type AlertSoundId = "sparkle" | "chime" | "bell" | "beep" | "gong";

export type TimerFont =
  | "poppins"
  | "inter"
  | "jetbrains"
  | "playfair"
  | "orbitron"
  | "dmsans";

/** One durable record in IndexedDB. One row per completed/partial segment or checked task. */
export interface StatEvent {
  id: string; // ULID
  /** local calendar day, YYYY-MM-DD */
  day: string;
  /** epoch ms of when the event happened */
  ts: number;
  kind: "focus" | "break" | "task";
  /** seconds spent in this segment (0 for task events) */
  seconds: number;
  /** true when the segment ran to completion (vs partial via reset-full-cycle / end session) */
  completed: boolean;
  /** timer mode that produced it */
  timerMode: TimerMode;
}

export interface StreakState {
  /** consecutive days with at least one completed focus timer */
  length: number;
  /** longest streak ever reached */
  longest: number;
  /** last day a focus timer completed, YYYY-MM-DD */
  lastDay: string | null;
}

export interface Subtask {
  id: string;
  text: string;
  done: boolean;
}

export interface Task {
  id: string;
  text: string;
  done: boolean;
  subtasks: Subtask[];
  /** epoch ms created */
  createdAt: number;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  updatedAt: number;
}

export interface MusicFavorite {
  id: string;
  /** original url the user pasted */
  url: string;
  /** resolved embeddable url used in the iframe */
  embedUrl: string;
  provider: "spotify" | "youtube" | "soundcloud" | "unknown";
  title: string;
  addedAt: number;
}

export type ThemeCategory =
  | "gradients"
  | "scenic"
  | "nature"
  | "urban"
  | "interior"
  | "animated";

export interface ThemeDef {
  id: string;
  name: string;
  category: ThemeCategory;
  /** full CSS `background` value applied to the backdrop layer */
  background: string;
  /** accent color for controls/highlights */
  accent: string;
  /** optional bundled photographic scene shown behind the UI (dimmed, unblurred) */
  scene?: string;
  /** rgba tint for glassy panels */
  panel: string;
  /** panel border color */
  panelBorder: string;
  /** subtle text shadow for readability on bright themes */
  textShadow?: string;
  /** renders the animated overlay layer (respects "disable animated themes") */
  animated?: "forest" | "aurora" | "rain" | "fog";
}

export interface SoundDef {
  id: string;
  name: string;
  category: "nature" | "weather" | "interior" | "lifestyle" | "focus";
  /** short description shown on hover */
  hint: string;
}

export type SoundCategory = "all" | SoundDef["category"];

export interface Quote {
  content: string;
  author: string | null;
  category: "motivational" | "inspirational" | "selfcare" | "gratitude";
}

export type QuoteCategory = "all" | Quote["category"];

export interface TimerSettings {
  mode: TimerMode;
  /** seconds */
  pomodoroFocus: number;
  pomodoroShort: number;
  pomodoroLong: number;
  countdownDuration: number;
  animedoroFocus: number;
  animedoroBreak: number;
  focus52: number;
  break17: number;
  focus90: number;
  break20: number;
  /** focus rounds before a long break */
  roundCount: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  playSound: boolean;
  alertSound: AlertSoundId;
  alertVolume: number;
  celebrate: boolean;
  showNotification: boolean;
  showStreaks: boolean;
  timerStyle: TimerStyle;
  showNumericTimer: boolean;
  timerFont: TimerFont;
  clockFont: TimerFont;
  taskLink: boolean;
}

export interface UiPrefs {
  clock24h: boolean;
  clockSeconds: boolean;
  clockFont: TimerFont;
  showQuotesHome: boolean;
  showQuotesFocus: boolean;
  quoteCategory: QuoteCategory;
  dailyGoalMinutes: number;
  disableAnimatedThemes: boolean;
  clearMode: boolean;
  preventSleep: boolean;
  themeRandomizer: "off" | "all" | ThemeCategory;
  defaultSettingsTab: string;
}

export interface AppearanceState {
  /** theme per dashboard mode */
  themeHome: string;
  themeFocus: string;
  themeAmbient: string;
  /** custom background image (dataURL, stored here not in IDB; kept small) */
  customBg: string | null;
  customBgMode: string | null;
  videoFavorites: MusicFavorite[];
  appliedVideo: string | null; // embed url
}

export interface BackupFile {
  app: "cofus";
  version: 1;
  exportedAt: string;
  data: {
    timer: TimerSettings;
    ui: UiPrefs;
    tasks: Task[];
    notes: Note[];
    appearance: AppearanceState;
    streaks: StreakState;
    meta: Record<string, unknown>;
    events: StatEvent[];
  };
}
