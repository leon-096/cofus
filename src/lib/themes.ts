import type { ThemeDef, ThemeCategory } from "./types";

// 24 handcrafted themes, original artwork rendered purely in CSS.
// Each theme = a background (layered gradients), an accent, and glass panel tints.
export const THEMES: ThemeDef[] = [
  // ── Gradients & Colors (6) ──
  {
    id: "ember-dusk", name: "Ember Dusk", category: "gradients",
    background: "linear-gradient(135deg, #1a1030 0%, #3b1d5e 34%, #8b3a8f 58%, #e0653a 82%, #f2a541 100%)",
    accent: "#f2a541", panel: "rgba(24, 14, 40, 0.62)", panelBorder: "rgba(255,255,255,0.14)",
    textShadow: "0 1px 12px rgba(20,8,30,0.55)",
  },
  {
    id: "violet-horizon", name: "Violet Horizon", category: "gradients",
    background: "linear-gradient(180deg, #0f0a24 0%, #2b1e5c 45%, #6d4bb5 78%, #c689e0 100%)",
    accent: "#c689e0", panel: "rgba(16, 10, 36, 0.6)", panelBorder: "rgba(255,255,255,0.13)",
    textShadow: "0 1px 12px rgba(15,8,30,0.5)",
  },
  {
    id: "peach-sunrise", name: "Peach Sunrise", category: "gradients",
    background: "linear-gradient(160deg, #2a1436 0%, #7a2f5f 38%, #e06a5a 70%, #ffb88a 100%)",
    accent: "#ffb88a", panel: "rgba(42, 18, 46, 0.6)", panelBorder: "rgba(255,255,255,0.15)",
    textShadow: "0 1px 12px rgba(40,12,40,0.5)",
  },
  {
    id: "deep-sea", name: "Deep Sea", category: "gradients",
    background: "linear-gradient(180deg, #02101f 0%, #05334d 48%, #0a5c6e 80%, #159e8c 100%)",
    accent: "#3fd0b6", panel: "rgba(2, 16, 30, 0.62)", panelBorder: "rgba(255,255,255,0.12)",
    textShadow: "0 1px 12px rgba(1,10,20,0.55)",
  },
  {
    id: "rose-quartz", name: "Rose Quartz", category: "gradients",
    background: "linear-gradient(150deg, #241026 0%, #5e2a4d 40%, #b45a7d 72%, #f2a2b8 100%)",
    accent: "#f2a2b8", panel: "rgba(32, 12, 30, 0.6)", panelBorder: "rgba(255,255,255,0.14)",
    textShadow: "0 1px 12px rgba(30,10,25,0.5)",
  },
  {
    id: "charcoal-mint", name: "Charcoal Mint", category: "gradients",
    background: "linear-gradient(165deg, #101418 0%, #1d2733 52%, #2e5548 82%, #52b79a 100%)",
    accent: "#52b79a", panel: "rgba(14, 18, 22, 0.62)", panelBorder: "rgba(255,255,255,0.12)",
    textShadow: "0 1px 12px rgba(10,14,18,0.5)",
  },

  // ── Scenic (5) ──
  {
    id: "desert-dune", name: "Desert Dune", category: "scenic",
    background:
      "radial-gradient(120% 60% at 50% 108%, #d98e4a 0%, rgba(217,142,74,0) 55%)," +
      "linear-gradient(180deg, #1b1030 0%, #58284f 40%, #b45a4a 72%, #e8a45c 100%)",
    accent: "#f0b060", panel: "rgba(26, 14, 36, 0.6)", panelBorder: "rgba(255,255,255,0.14)",
    textShadow: "0 1px 12px rgba(25,12,30,0.5)",
  },
  {
    id: "fuji-dawn", name: "Fuji Dawn", category: "scenic",
    background:
      "radial-gradient(80% 42% at 50% 78%, #232a3e 0%, rgba(35,42,62,0) 60%)," +
      "radial-gradient(60% 30% at 50% 76%, #10131d 0%, rgba(16,19,29,0) 62%)," +
      "linear-gradient(180deg, #141a2e 0%, #4a4e78 42%, #c98ba8 74%, #f4c9a8 100%)",
    accent: "#f4c9a8", panel: "rgba(18, 22, 38, 0.62)", panelBorder: "rgba(255,255,255,0.14)",
    textShadow: "0 1px 12px rgba(15,18,30,0.5)",
  },
  {
    id: "coastal-breeze", name: "Coastal Breeze", category: "scenic",
    background:
      "radial-gradient(90% 45% at 20% 100%, #2e7f8f 0%, rgba(46,127,143,0) 58%)," +
      "linear-gradient(180deg, #0d2233 0%, #14496b 45%, #3f8ba3 78%, #a8d8d0 100%)",
    accent: "#8fd4c8", panel: "rgba(10, 28, 42, 0.6)", panelBorder: "rgba(255,255,255,0.13)",
    textShadow: "0 1px 12px rgba(8,22,34,0.5)",
  },
  {
    id: "golden-gate-fog", name: "Golden Gate Fog", category: "scenic",
    background:
      "radial-gradient(70% 40% at 65% 62%, rgba(230,140,60,0.5) 0%, rgba(230,140,60,0) 60%)," +
      "linear-gradient(180deg, #23232e 0%, #4a4050 48%, #8a6a68 80%, #c99a6e 100%)",
    accent: "#e0a060", panel: "rgba(28, 26, 34, 0.62)", panelBorder: "rgba(255,255,255,0.13)",
    textShadow: "0 1px 12px rgba(20,18,26,0.5)",
  },
  {
    id: "starfield-night", name: "Starfield Night", category: "scenic",
    background:
      "radial-gradient(1.5px 1.5px at 12% 22%, #fff 40%, transparent 42%)," +
      "radial-gradient(1px 1px at 38% 12%, #ffd 40%, transparent 42%)," +
      "radial-gradient(1.5px 1.5px at 64% 30%, #fff 40%, transparent 42%)," +
      "radial-gradient(1px 1px at 82% 18%, #fdf 40%, transparent 42%)," +
      "radial-gradient(1px 1px at 25% 44%, #ccf 40%, transparent 42%)," +
      "radial-gradient(1.5px 1.5px at 74% 52%, #fff 40%, transparent 42%)," +
      "radial-gradient(1px 1px at 50% 8%, #ffd 40%, transparent 42%)," +
      "radial-gradient(1px 1px at 90% 40%, #ddf 40%, transparent 42%)," +
      "linear-gradient(180deg, #050814 0%, #0c1430 52%, #1a2a52 82%, #2c3f6e 100%)",
    accent: "#9fb4ff", panel: "rgba(6, 10, 22, 0.62)", panelBorder: "rgba(255,255,255,0.12)",
    textShadow: "0 1px 12px rgba(4,6,14,0.6)",
  },

  // ── Nature (4) ──
  {
    id: "forest-static", name: "Quiet Forest", category: "nature",
    background:
      "radial-gradient(80% 50% at 50% 110%, #1e3d24 0%, rgba(30,61,36,0) 60%)," +
      "linear-gradient(180deg, #0a1a12 0%, #16341f 48%, #2a5c34 80%, #4a8a50 100%)",
    accent: "#7cc98a", panel: "rgba(10, 24, 16, 0.62)", panelBorder: "rgba(255,255,255,0.12)",
    textShadow: "0 1px 12px rgba(8,18,12,0.55)",
  },
  {
    id: "lavender-field", name: "Lavender Field", category: "nature",
    background:
      "radial-gradient(110% 55% at 50% 108%, #6a4a9e 0%, rgba(106,74,158,0) 58%)," +
      "linear-gradient(180deg, #171228 0%, #3a2a5e 44%, #7a5aa8 76%, #b898d8 100%)",
    accent: "#c4a8e8", panel: "rgba(20, 14, 32, 0.6)", panelBorder: "rgba(255,255,255,0.13)",
    textShadow: "0 1px 12px rgba(16,10,26,0.5)",
  },
  {
    id: "underwater-reef", name: "Underwater Reef", category: "nature",
    background:
      "radial-gradient(90% 60% at 50% -10%, rgba(120,220,200,0.35) 0%, rgba(120,220,200,0) 55%)," +
      "linear-gradient(180deg, #021826 0%, #06384e 45%, #0a6070 78%, #128f7e 100%)",
    accent: "#4ad4b8", panel: "rgba(2, 20, 30, 0.62)", panelBorder: "rgba(255,255,255,0.12)",
    textShadow: "0 1px 12px rgba(2,14,22,0.55)",
  },
  {
    id: "autumn-park", name: "Autumn Park", category: "nature",
    background:
      "radial-gradient(80% 45% at 70% 100%, #8a4a26 0%, rgba(138,74,38,0) 58%)," +
      "linear-gradient(180deg, #1c1210 0%, #48261a 46%, #8a4a26 76%, #d28a3e 100%)",
    accent: "#e0a45c", panel: "rgba(24, 14, 12, 0.62)", panelBorder: "rgba(255,255,255,0.13)",
    textShadow: "0 1px 12px rgba(20,10,8,0.5)",
  },

  // ── Urban (4) ──
  {
    id: "lofi-city", name: "Lofi City", category: "urban",
    background:
      "radial-gradient(60% 40% at 30% 88%, rgba(240,170,90,0.4) 0%, rgba(240,170,90,0) 60%)," +
      "radial-gradient(50% 35% at 72% 78%, rgba(180,110,200,0.35) 0%, rgba(180,110,200,0) 60%)," +
      "linear-gradient(180deg, #131020 0%, #2a2040 46%, #4a3860 76%, #7a5a80 100%)",
    accent: "#e8a870", panel: "rgba(16, 12, 26, 0.62)", panelBorder: "rgba(255,255,255,0.13)",
    textShadow: "0 1px 12px rgba(14,10,24,0.5)",
  },
  {
    id: "neon-street", name: "Neon Street", category: "urban",
    background:
      "radial-gradient(45% 30% at 24% 70%, rgba(255,60,120,0.5) 0%, rgba(255,60,120,0) 62%)," +
      "radial-gradient(45% 30% at 76% 60%, rgba(40,220,220,0.45) 0%, rgba(40,220,220,0) 62%)," +
      "linear-gradient(180deg, #0a0812 0%, #181428 50%, #241a3c 80%, #30204e 100%)",
    accent: "#ff5a96", panel: "rgba(10, 8, 18, 0.64)", panelBorder: "rgba(255,255,255,0.14)",
    textShadow: "0 1px 14px rgba(8,6,16,0.6)",
  },
  {
    id: "rainy-window", name: "Rainy Window", category: "urban",
    background:
      "radial-gradient(70% 45% at 50% 30%, rgba(90,130,160,0.4) 0%, rgba(90,130,160,0) 60%)," +
      "linear-gradient(180deg, #0c1218 0%, #1a2632 48%, #2c4050 78%, #4a6478 100%)",
    accent: "#8fb8d0", panel: "rgba(10, 16, 22, 0.62)", panelBorder: "rgba(255,255,255,0.12)",
    textShadow: "0 1px 12px rgba(8,12,18,0.55)",
    animated: "rain",
  },
  {
    id: "tokyo-night", name: "Tokyo Night", category: "urban",
    background:
      "radial-gradient(50% 35% at 18% 82%, rgba(230,80,140,0.4) 0%, rgba(230,80,140,0) 60%)," +
      "radial-gradient(55% 40% at 82% 70%, rgba(80,140,255,0.35) 0%, rgba(80,140,255,0) 62%)," +
      "linear-gradient(180deg, #0a0c1a 0%, #161e3a 48%, #243260 78%, #34467e 100%)",
    accent: "#e86a9e", panel: "rgba(8, 10, 20, 0.62)", panelBorder: "rgba(255,255,255,0.13)",
    textShadow: "0 1px 12px rgba(6,8,16,0.55)",
  },

  // ── Interior (3) ──
  {
    id: "cozy-fireplace", name: "Cozy Fireplace", category: "interior",
    background:
      "radial-gradient(55% 40% at 50% 92%, rgba(255,140,40,0.55) 0%, rgba(255,140,40,0) 60%)," +
      "linear-gradient(180deg, #140c08 0%, #2e1a10 46%, #50301a 76%, #7a4a24 100%)",
    accent: "#f0a050", panel: "rgba(20, 12, 8, 0.62)", panelBorder: "rgba(255,255,255,0.13)",
    textShadow: "0 1px 12px rgba(16,10,6,0.55)",
  },
  {
    id: "dark-academia", name: "Dark Academia", category: "interior",
    background:
      "radial-gradient(70% 45% at 50% 20%, rgba(180,140,80,0.22) 0%, rgba(180,140,80,0) 58%)," +
      "linear-gradient(180deg, #0e0b08 0%, #221a12 48%, #3a2c1e 78%, #56432c 100%)",
    accent: "#c8a060", panel: "rgba(14, 10, 8, 0.64)", panelBorder: "rgba(255,255,255,0.12)",
    textShadow: "0 1px 12px rgba(10,8,6,0.6)",
  },
  {
    id: "morning-library", name: "Morning Library", category: "interior",
    background:
      "radial-gradient(80% 50% at 30% 15%, rgba(255,220,150,0.3) 0%, rgba(255,220,150,0) 58%)," +
      "linear-gradient(180deg, #171310 0%, #2e261c 46%, #4a3c2a 76%, #6a5638 100%)",
    accent: "#e0c080", panel: "rgba(20, 16, 12, 0.62)", panelBorder: "rgba(255,255,255,0.13)",
    textShadow: "0 1px 12px rgba(16,12,8,0.55)",
  },

  // ── Animated (2) ──
  {
    id: "deep-forest", name: "Deep Forest", category: "animated",
    background:
      "radial-gradient(80% 55% at 50% 112%, #1e4428 0%, rgba(30,68,40,0) 62%)," +
      "linear-gradient(180deg, #05130b 0%, #0e2b18 46%, #1c4a2a 76%, #2f6e3e 100%)",
    accent: "#8ad4a0", panel: "rgba(6, 18, 10, 0.62)", panelBorder: "rgba(255,255,255,0.12)",
    textShadow: "0 1px 12px rgba(4,12,8,0.6)",
    animated: "forest",
  },
  {
    id: "aurora-drift", name: "Aurora Drift", category: "animated",
    background:
      "radial-gradient(1px 1px at 20% 18%, #fff 40%, transparent 42%)," +
      "radial-gradient(1px 1px at 70% 10%, #dfd 40%, transparent 42%)," +
      "radial-gradient(1.5px 1.5px at 45% 26%, #fff 40%, transparent 42%)," +
      "radial-gradient(1px 1px at 86% 24%, #dff 40%, transparent 42%)," +
      "linear-gradient(180deg, #030812 0%, #0a1626 55%, #12283a 82%, #1a3846 100%)",
    accent: "#7ce8c8", panel: "rgba(4, 10, 18, 0.62)", panelBorder: "rgba(255,255,255,0.12)",
    textShadow: "0 1px 12px rgba(2,6,10,0.6)",
    animated: "aurora",
  },
];

export const THEME_CATEGORIES: { id: ThemeCategory; label: string }[] = [
  { id: "gradients", label: "Gradients & Colors" },
  { id: "scenic", label: "Scenic" },
  { id: "nature", label: "Nature" },
  { id: "urban", label: "Urban" },
  { id: "interior", label: "Interior" },
  { id: "animated", label: "Animated" },
];

export const DEFAULT_THEME_ID = "deep-forest";

export function getTheme(id: string): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? THEMES.find((t) => t.id === DEFAULT_THEME_ID)!;
}
