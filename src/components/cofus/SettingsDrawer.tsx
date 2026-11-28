"use client";
import { useEffect, useRef, useState } from "react";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Palette, Clock3, Timer as TimerIcon, BarChart3, Quote, Sparkles, Database,
  Plus, Trash2, Download, Upload, DownloadCloud, Play, Wallpaper,
} from "lucide-react";
import { useUiStore } from "@/lib/stores/ui";
import { useTimerStore } from "@/lib/stores/timer";
import { useMetaStore } from "@/lib/stores/meta";
import { useAppearanceStore } from "@/lib/stores/appearance";
import { THEMES, THEME_CATEGORIES } from "@/lib/themes";
import { soundEngine } from "@/lib/audio/engine";
import { parseVideoId, videoEmbedUrl } from "@/lib/music";
import { canInstall, promptInstall, onInstallAvailabilityChange } from "@/lib/pwa";
import { exportBackup, importBackup, wipeEverything } from "@/hooks/useBackup";
import { useWakeLock } from "@/hooks/useWakeLock";
import { useDailyQuote } from "@/hooks/useQuote";
import StatsView, { GoalEditor } from "./StatsView";
import { FONT_VARS } from "./TimerDisplay";
import { toast } from "sonner";
import type { ThemeDef, TimerMode, TimerStyle, AlertSoundId, ThemeCategory } from "@/lib/types";

const TABS = [
  { id: "themes", label: "Themes", icon: Palette },
  { id: "clock", label: "Clock", icon: Clock3 },
  { id: "timer", label: "Focus Timer", icon: TimerIcon },
  { id: "stats", label: "Stats", icon: BarChart3 },
  { id: "quotes", label: "Quotes", icon: Quote },
  { id: "extras", label: "Extras", icon: Sparkles },
  { id: "data", label: "Data & About", icon: Database },
] as const;

export default function SettingsDrawer({ theme }: { theme: ThemeDef }) {
  const open = useUiStore((s) => s.settingsOpen);
  const tab = useUiStore((s) => s.settingsTab);
  const closeSettings = useUiStore((s) => s.closeSettings);
  const setSettingsTab = useUiStore((s) => s.setSettingsTab);

  return (
    <Sheet open={open} onOpenChange={(v) => !v && closeSettings()}>
      <SheetContent
        side="right"
        className="cofus-glass flex w-full gap-0 border-white/15 p-0 sm:w-[520px] [&>button]:text-white/80"
      >
        {/* nav rail */}
        <nav className="flex w-[68px] shrink-0 flex-col items-center gap-1 border-r border-white/10 py-6" aria-label="Settings sections">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setSettingsTab(id)}
              aria-label={label}
              className={`flex w-[56px] flex-col items-center gap-0.5 rounded-xl py-2 text-[9px] font-medium tracking-wide transition-colors ${
                tab === id ? "bg-white/12 text-white" : "text-white/55 hover:bg-white/8 hover:text-white/85"
              }`}
            >
              <Icon className="h-4.5 w-4.5" style={tab === id ? { color: theme.accent } : undefined} />
              {label.split(" ")[0]}
            </button>
          ))}
        </nav>

        {/* content */}
        <div className="cofus-scroll flex-1 overflow-y-auto px-5 py-6">
          <SheetHeader className="p-0 pb-4">
            <SheetTitle className="text-white">{TABS.find((t) => t.id === tab)?.label ?? "Settings"}</SheetTitle>
            <SheetDescription className="text-white/60">
              {tab === "themes" && "Pick your theme for each mode — everything is free."}
              {tab === "clock" && "Clock format, seconds, and typography."}
              {tab === "timer" && "Tune the five timer modes and their behavior."}
              {tab === "stats" && "Refine your workflow with insights into your productivity."}
              {tab === "quotes" && "Pick a quote to keep you motivated through the day."}
              {tab === "extras" && "Display name, performance tweaks and quality-of-life extras."}
              {tab === "data" && "Backups, import/export and the danger zone."}
            </SheetDescription>
          </SheetHeader>

          {tab === "themes" && <ThemesTab theme={theme} />}
          {tab === "clock" && <ClockTab theme={theme} />}
          {tab === "timer" && <TimerTab theme={theme} />}
          {tab === "stats" && (
            <div className="flex flex-col gap-5">
              <StatsView theme={theme} compact />
              <div>
                <h3 className="mb-2 text-sm font-semibold text-white/85">Daily focus goal</h3>
                <GoalEditor theme={theme} />
              </div>
            </div>
          )}
          {tab === "quotes" && <QuotesTab theme={theme} />}
          {tab === "extras" && <ExtrasTab theme={theme} />}
          {tab === "data" && <DataTab theme={theme} />}
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ─── Themes ──────────────────────────────────────────────────────────── */

function ThemesTab({ theme }: { theme: ThemeDef }) {
  const mode = useUiStore((s) => s.mode);
  const [modeTab, setModeTab] = useState<"home" | "focus" | "ambient">(mode);
  const appearance = useAppearanceStore();
  const [category, setCategory] = useState<"all" | ThemeCategory>("all");
  const [videoUrl, setVideoUrl] = useState("");
  const [installCan, setInstallCan] = useState(canInstall());

  useEffect(() => onInstallAvailabilityChange(() => setInstallCan(canInstall())), []);

  const current = modeTab === "home" ? appearance.themeHome : modeTab === "focus" ? appearance.themeFocus : appearance.themeAmbient;
  const list = THEMES.filter((t) => category === "all" || t.category === category);

  const onFile = async (file: File) => {
    if (!/\.(jpe?g|png|webp|heic)$/i.test(file.name)) {
      toast.error("Unsupported file", { description: "Use JPG, PNG, WEBP or HEIC." });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File too large", { description: "Custom backgrounds must be under 5 MB." });
      return;
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    appearance.setCustomBg(dataUrl, modeTab);
    toast.success("Custom background applied", { description: `Shown in ${modeTab} mode.` });
  };

  const addVideo = () => {
    const id = parseVideoId(videoUrl);
    if (!id) {
      toast.error("Not a YouTube video link", { description: "Paste a youtube.com or youtu.be video URL." });
      return;
    }
    appearance.addVideoFavorite({
      id: `vid-${id}-${Date.now()}`,
      url: videoUrl,
      embedUrl: videoEmbedUrl(id),
      provider: "youtube",
      title: `Video background (${id})`,
      addedAt: Date.now(),
    });
    setVideoUrl("");
    toast.success("Video saved to your library");
  };

  return (
    <div className="flex flex-col gap-5">
      {/* mode tabs */}
      <div className="flex items-center gap-2">
        <div className="cofus-glass flex flex-1 rounded-full p-1" role="tablist" aria-label="Which mode to theme">
          {(["home", "focus", "ambient"] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={modeTab === m}
              onClick={() => setModeTab(m)}
              className="flex-1 rounded-full px-3 py-1.5 text-xs font-semibold capitalize"
              style={modeTab === m ? { background: theme.accent, color: "#0b0f14" } : { color: "rgba(255,255,255,0.75)" }}
            >
              {m}
            </button>
          ))}
        </div>
        <Button
          variant="secondary"
          className="h-9 rounded-full text-xs"
          onClick={() => appearance.applyThemeToAll(current)}
        >
          Apply to all modes
        </Button>
      </div>

      {/* category chips */}
      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => setCategory("all")}
          className="rounded-full px-3 py-1 text-xs font-medium"
          style={category === "all" ? { background: theme.accent, color: "#0b0f14" } : { background: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.8)" }}
        >
          All
        </button>
        {THEME_CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id)}
            className="rounded-full px-3 py-1 text-xs font-medium"
            style={category === c.id ? { background: theme.accent, color: "#0b0f14" } : { background: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.8)" }}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* theme grid */}
      <div className="grid grid-cols-3 gap-2.5">
        {list.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              appearance.setThemeForMode(modeTab, t.id);
              appearance.setCustomBg(null, modeTab);
              appearance.setAppliedVideo(null);
            }}
            className="group text-left"
            aria-pressed={current === t.id}
          >
            <div
              className="relative aspect-[16/10] w-full overflow-hidden rounded-xl"
              style={{
                background: t.background,
                boxShadow: current === t.id ? `0 0 0 2px ${t.accent}` : "inset 0 0 0 1px rgba(255,255,255,0.14)",
              }}
            >
              <span className="absolute bottom-1 right-1.5 text-[10px] font-semibold text-white/90" style={{ textShadow: "0 1px 4px rgba(0,0,0,.6)" }}>
                12:30
              </span>
            </div>
            <div className={`mt-1 truncate text-[11px] ${current === t.id ? "text-white" : "text-white/65"}`}>{t.name}</div>
          </button>
        ))}
      </div>

      {/* custom background */}
      <div className="rounded-2xl bg-white/5 p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white/85">
          <Wallpaper className="h-4 w-4" style={{ color: theme.accent }} /> Custom background
        </h3>
        <p className="mt-1 text-xs text-white/55">
          Upload your own image for {modeTab} mode. JPG, PNG, WEBP or HEIC, max 5 MB. Stored locally, never uploaded.
        </p>
        <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/25 px-4 py-3 text-sm text-white/75 hover:border-white/50 hover:text-white">
          <Plus className="h-4 w-4" />
          {appearance.customBg && appearance.customBgMode === modeTab ? "Replace image" : "Drop file here or browse"}
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.heic,image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onFile(f);
              e.target.value = "";
            }}
          />
        </label>
        {appearance.customBg && appearance.customBgMode === modeTab && (
          <Button variant="ghost" className="mt-2 h-8 w-full text-xs text-white/70" onClick={() => appearance.setCustomBg(null, modeTab)}>
            Remove custom image
          </Button>
        )}
      </div>

      {/* video backgrounds */}
      <div className="rounded-2xl bg-white/5 p-4">
        <h3 className="text-sm font-semibold text-white/85">Video backgrounds</h3>
        <p className="mt-1 text-xs text-white/55">
          Favorite YouTube videos and apply them as animated backgrounds for {modeTab} mode.
        </p>
        <div className="mt-3 flex items-center gap-2">
          <Input
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addVideo()}
            placeholder="https://www.youtube.com/watch?v=..."
            className="rounded-full border-white/15 bg-white/10 text-white placeholder:text-white/40"
          />
          <Button className="shrink-0 rounded-full" style={{ background: theme.accent, color: "#0b0f14" }} onClick={addVideo}>
            Add
          </Button>
        </div>
        {appearance.videoFavorites.length > 0 && (
          <ul className="mt-3 flex flex-col gap-1.5">
            {appearance.videoFavorites.map((v) => (
              <li key={v.id} className="flex items-center gap-2 rounded-xl bg-white/5 p-2">
                <button
                  onClick={() => {
                    appearance.setCustomBg(null, modeTab);
                    appearance.setAppliedVideo(v.embedUrl);
                    toast.success("Video background applied");
                  }}
                  className="flex-1 truncate rounded-lg px-2 py-1 text-left text-sm text-white/85 hover:bg-white/10"
                >
                  {v.title}
                </button>
                {appearance.appliedVideo === v.embedUrl && (
                  <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: theme.accent }}>
                    applied
                  </span>
                )}
                <button onClick={() => appearance.removeVideoFavorite(v.id)} aria-label="Remove video" className="text-white/40 hover:text-white/80">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {appearance.appliedVideo && (
          <Button variant="ghost" className="mt-2 h-8 w-full text-xs text-white/70" onClick={() => appearance.setAppliedVideo(null)}>
            Stop video background
          </Button>
        )}
        {installCan && (
          <Button
            variant="secondary"
            className="mt-3 w-full"
            onClick={() => void promptInstall()}
          >
            <DownloadCloud className="mr-2 h-4 w-4" /> Install Cofus as an app
          </Button>
        )}
      </div>
    </div>
  );
}

/* ─── Clock ───────────────────────────────────────────────────────────────── */

const FONTS: { id: keyof typeof FONT_VARS; name: string }[] = [
  { id: "poppins", name: "Poppins" },
  { id: "inter", name: "Inter" },
  { id: "jetbrains", name: "JetBrains Mono" },
  { id: "playfair", name: "Playfair" },
  { id: "orbitron", name: "Orbitron" },
  { id: "dmsans", name: "DM Sans" },
];

function FontPicker({
  value, onChange, label, accent,
}: {
  value: keyof typeof FONT_VARS;
  onChange: (f: keyof typeof FONT_VARS) => void;
  label: string;
  accent: string;
}) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold text-white/85">{label}</h3>
      <div className="grid grid-cols-3 gap-2">
        {FONTS.map((f) => (
          <button
            key={f.id}
            onClick={() => onChange(f.id)}
            aria-pressed={value === f.id}
            className="rounded-xl bg-white/5 px-2 py-3 text-center transition-colors hover:bg-white/10"
            style={value === f.id ? { boxShadow: `0 0 0 1.5px ${accent}` } : undefined}
          >
            <div className="text-lg text-white/95" style={{ fontFamily: FONT_VARS[f.id] }}>
              25:00
            </div>
            <div className="mt-1 text-[10px] text-white/55">{f.name}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function ClockTab({ theme }: { theme: ThemeDef }) {
  const prefs = useUiStore((s) => s.prefs);
  const updatePrefs = useUiStore((s) => s.updatePrefs);
  const settings = useTimerStore((s) => s.settings);
  const updateSettings = useTimerStore((s) => s.updateSettings);

  return (
    <div className="flex flex-col gap-6">
      <SettingRow label="24-hour clock" hint="Switch between 12-hour (AM/PM) and 24-hour formats.">
        <Switch checked={prefs.clock24h} onCheckedChange={(v) => updatePrefs({ clock24h: v })} />
      </SettingRow>
      <SettingRow label="Show seconds" hint="Add a seconds readout to the Home clock.">
        <Switch checked={prefs.clockSeconds} onCheckedChange={(v) => updatePrefs({ clockSeconds: v })} />
      </SettingRow>
      <FontPicker
        label="Clock font"
        value={prefs.clockFont}
        accent={theme.accent}
        onChange={(f) => updatePrefs({ clockFont: f })}
      />
      <FontPicker
        label="Timer font"
        value={settings.timerFont}
        accent={theme.accent}
        onChange={(f) => updateSettings({ timerFont: f })}
      />
    </div>
  );
}

/* ─── Focus Timer ─────────────────────────────────────────────────────────── */

const MODES: { id: TimerMode; label: string }[] = [
  { id: "pomodoro", label: "Pomodoro" },
  { id: "countdown", label: "Countdown" },
  { id: "stopwatch", label: "Stopwatch (Count-up)" },
  { id: "animedoro", label: "Animedoro" },
  { id: "52-17", label: "52/17" },
];

const STYLES: { id: TimerStyle; label: string }[] = [
  { id: "default", label: "Default digits" },
  { id: "flip", label: "Flip clock" },
  { id: "progressbar", label: "Progress bar" },
  { id: "gauge", label: "Gauge" },
  { id: "dotmatrix", label: "Dot matrix" },
  { id: "pie", label: "Pie" },
];

const ALERTS: { id: AlertSoundId; label: string }[] = [
  { id: "sparkle", label: "Sparkle" },
  { id: "chime", label: "Chime" },
  { id: "bell", label: "Bell" },
  { id: "beep", label: "Digital beep" },
  { id: "gong", label: "Gong" },
];

function MinuteInput({
  label, seconds, onChange, accent,
}: {
  label: string;
  seconds: number;
  onChange: (s: number) => void;
  accent: string;
}) {
  const [focused, setFocused] = useState(false);
  const [text, setText] = useState(String(Math.round(seconds / 60)));
  const [lastSeconds, setLastSeconds] = useState(seconds);
  const pendingRef = useRef(text);
  const committedRef = useRef(seconds);

  useEffect(() => {
    pendingRef.current = text;
  }, [text]);

  // adjust state during render (not in an effect) when the prop changes externally
  if (!focused && seconds !== lastSeconds) {
    setLastSeconds(seconds);
    setText(String(Math.round(seconds / 60)));
  }

  useEffect(() => {
    committedRef.current = seconds;
  }, [seconds]);

  // commit pending edits when the input unmounts (e.g. drawer closed via Escape/Close)
  useEffect(() => {
    return () => {
      const n = Math.max(1, Math.min(180, Number(pendingRef.current) || 1));
      if (n * 60 !== committedRef.current) onChange(n * 60);
    };
  }, []);

  return (
    <label className="flex items-center justify-between gap-2">
      <span className="text-sm text-white/80">{label}</span>
      <span className="flex items-center gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value.replace(/[^\d]/g, ""))}
          onFocus={() => setFocused(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
          onBlur={() => {
            setFocused(false);
            const n = Math.max(1, Math.min(180, Number(text) || 1));
            onChange(n * 60);
            setText(String(n));
          }}
          inputMode="numeric"
          aria-label={`${label} in minutes`}
          className="w-16 rounded-xl bg-white/10 px-2 py-1.5 text-right text-sm text-white/95 outline-none"
          style={focused ? { boxShadow: `0 0 0 1.5px ${accent}` } : undefined}
        />
        <span className="text-xs text-white/50">min</span>
      </span>
    </label>
  );
}

function TimerTab({ theme }: { theme: ThemeDef }) {
  const settings = useTimerStore((s) => s.settings);
  const update = useTimerStore((s) => s.updateSettings);
  const requestNotificationPermission = async () => {
    if (typeof Notification === "undefined") {
      toast.error("Notifications unsupported in this browser");
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm !== "granted") {
      toast("Notifications stay off", { description: "Permission was not granted." });
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h3 className="mb-2 text-sm font-semibold text-white/85">Timer mode</h3>
        <Select value={settings.mode} onValueChange={(v) => update({ mode: v as TimerMode })}>
          <SelectTrigger className="w-full border-white/15 bg-white/10 text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="border-white/15 bg-[#1a1f24] text-white">
            {MODES.map((m) => (
              <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {(settings.mode === "pomodoro" || settings.mode === "animedoro" || settings.mode === "52-17") && (
        <div className="flex flex-col gap-3 rounded-2xl bg-white/5 p-4">
          {settings.mode === "pomodoro" && (
            <>
              <MinuteInput label="Focus length" seconds={settings.pomodoroFocus} accent={theme.accent} onChange={(s) => update({ pomodoroFocus: s })} />
              <MinuteInput label="Short break" seconds={settings.pomodoroShort} accent={theme.accent} onChange={(s) => update({ pomodoroShort: s })} />
              <MinuteInput label="Long break" seconds={settings.pomodoroLong} accent={theme.accent} onChange={(s) => update({ pomodoroLong: s })} />
            </>
          )}
          {settings.mode === "animedoro" && (
            <>
              <MinuteInput label="Focus length" seconds={settings.animedoroFocus} accent={theme.accent} onChange={(s) => update({ animedoroFocus: s })} />
              <MinuteInput label="Anime/break length" seconds={settings.animedoroBreak} accent={theme.accent} onChange={(s) => update({ animedoroBreak: s })} />
            </>
          )}
          {settings.mode === "52-17" && (
            <>
              <MinuteInput label="Focus length" seconds={settings.focus52} accent={theme.accent} onChange={(s) => update({ focus52: s })} />
              <MinuteInput label="Break length" seconds={settings.break17} accent={theme.accent} onChange={(s) => update({ break17: s })} />
            </>
          )}
          <SettingRow label="Long break every N focus rounds" hint="Tally dots follow this number (2-8).">
            <div className="flex items-center gap-2">
              <Button
                variant="secondary" size="sm" className="h-8 w-8 rounded-full p-0"
                onClick={() => update({ roundCount: Math.max(2, settings.roundCount - 1) })}
                aria-label="Fewer rounds"
              >
                −
              </Button>
              <span className="w-6 text-center text-sm font-semibold text-white">{Math.max(2, settings.roundCount)}</span>
              <Button
                variant="secondary" size="sm" className="h-8 w-8 rounded-full p-0"
                onClick={() => update({ roundCount: Math.min(8, settings.roundCount + 1) })}
                aria-label="More rounds"
              >
                +
              </Button>
            </div>
          </SettingRow>
        </div>
      )}

      {settings.mode === "countdown" && (
        <div className="flex flex-col gap-3 rounded-2xl bg-white/5 p-4">
          <MinuteInput label="Countdown length" seconds={settings.countdownDuration} accent={theme.accent} onChange={(s) => update({ countdownDuration: s })} />
        </div>
      )}

      <SettingRow label="Auto-start breaks" hint="When a focus session ends, the break starts by itself.">
        <Switch checked={settings.autoStartBreaks} onCheckedChange={(v) => update({ autoStartBreaks: v })} />
      </SettingRow>
      <SettingRow label="Auto-start next focus" hint="When a break ends, the next focus starts by itself.">
        <Switch checked={settings.autoStartFocus} onCheckedChange={(v) => update({ autoStartFocus: v })} />
      </SettingRow>
      <SettingRow label="Timer style" hint="Six styles, all unlocked.">
        <Select value={settings.timerStyle} onValueChange={(v) => update({ timerStyle: v as TimerStyle })}>
          <SelectTrigger className="w-40 border-white/15 bg-white/10 text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="border-white/15 bg-[#1a1f24] text-white">
            {STYLES.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SettingRow>
      {settings.timerStyle !== "default" && settings.timerStyle !== "flip" && (
        <SettingRow label="Show numeric timer" hint="Overlay the digits on styled timers.">
          <Switch checked={settings.showNumericTimer} onCheckedChange={(v) => update({ showNumericTimer: v })} />
        </SettingRow>
      )}

      <div className="rounded-2xl bg-white/5 p-4">
        <h3 className="mb-3 text-sm font-semibold text-white/85">Alerts</h3>
        <SettingRow label="Play alert sound">
          <Switch checked={settings.playSound} onCheckedChange={(v) => update({ playSound: v })} />
        </SettingRow>
        <div className="mt-3">
          <h4 className="mb-2 text-xs uppercase tracking-wider text-white/55">Alert sound</h4>
          <div className="grid grid-cols-2 gap-1.5">
            {ALERTS.map((a) => (
              <button
                key={a.id}
                onClick={() => update({ alertSound: a.id })}
                className="flex items-center justify-between rounded-xl bg-white/8 px-3 py-2 text-sm text-white/85 hover:bg-white/14"
                style={settings.alertSound === a.id ? { boxShadow: `0 0 0 1.5px ${theme.accent}` } : undefined}
                aria-pressed={settings.alertSound === a.id}
              >
                {a.label}
                <Play
                  className="h-3.5 w-3.5"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundEngine.playAlert(a.id, settings.alertVolume);
                  }}
                  aria-label={`Preview ${a.label}`}
                />
              </button>
            ))}
          </div>
        </div>
        <label className="mt-3 block">
          <span className="text-xs uppercase tracking-wider text-white/55">Alert volume — {Math.round(settings.alertVolume * 100)}%</span>
          <input
            type="range" min={0} max={1} step={0.05} value={settings.alertVolume}
            onChange={(e) => update({ alertVolume: Number(e.target.value) })}
            aria-label="Alert volume"
            className="mt-1 w-full"
          />
        </label>
        <Button
          variant="secondary"
          className="mt-3 w-full"
          onClick={() => soundEngine.playAlert(settings.alertSound, settings.alertVolume)}
        >
          <Play className="mr-2 h-4 w-4" /> Test alert
        </Button>
      </div>

      <SettingRow label="Celebrate completions" hint="Confetti plus your focus total after each completed focus timer.">
        <Switch checked={settings.celebrate} onCheckedChange={(v) => update({ celebrate: v })} />
      </SettingRow>
      <SettingRow label="Browser notifications" hint="Get a notification when a session ends (beta).">
        <Switch
          checked={settings.showNotification}
          onCheckedChange={(v) => {
            update({ showNotification: v });
            if (v) void requestNotificationPermission();
          }}
        />
      </SettingRow>
      <SettingRow label="Show streak counter" hint="The flame count in the bottom-right pill.">
        <Switch checked={settings.showStreaks} onCheckedChange={(v) => update({ showStreaks: v })} />
      </SettingRow>
      <SettingRow label="Link tasks to the timer" hint="Pick a task in the Tasks panel; after each focus timer Cofus asks whether to check it off.">
        <Switch checked={settings.taskLink} onCheckedChange={(v) => update({ taskLink: v })} />
      </SettingRow>
    </div>
  );
}

/* ─── Quotes ──────────────────────────────────────────────────────────── */

function QuotesTab({ theme }: { theme: ThemeDef }) {
  const prefs = useUiStore((s) => s.prefs);
  const updatePrefs = useUiStore((s) => s.updatePrefs);
  const quote = useDailyQuote();

  return (
    <div className="flex flex-col gap-6">
      {quote && (
        <div className="rounded-2xl bg-white/5 p-4">
          <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/50">Today&rsquo;s quote</div>
          <p className="mt-2 text-sm leading-relaxed text-white/90">&ldquo;{quote.content}&rdquo;</p>
        </div>
      )}
      <SettingRow label="Quote category" hint="Rotate within one category, or all of them.">
        <Select value={prefs.quoteCategory} onValueChange={(v) => updatePrefs({ quoteCategory: v as typeof prefs.quoteCategory })}>
          <SelectTrigger className="w-40 border-white/15 bg-white/10 text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="border-white/15 bg-[#1a1f24] text-white">
            <SelectItem value="all">All quotes</SelectItem>
            <SelectItem value="motivational">Motivational</SelectItem>
            <SelectItem value="inspirational">Inspirational</SelectItem>
            <SelectItem value="selfcare">Self Care</SelectItem>
            <SelectItem value="gratitude">Gratitude</SelectItem>
          </SelectContent>
        </Select>
      </SettingRow>
      <SettingRow label="Show quotes in Focus mode">
        <Switch checked={prefs.showQuotesFocus} onCheckedChange={(v) => updatePrefs({ showQuotesFocus: v })} />
      </SettingRow>
      <SettingRow label="Show quotes in Home">
        <Switch checked={prefs.showQuotesHome} onCheckedChange={(v) => updatePrefs({ showQuotesHome: v })} />
      </SettingRow>
      <p className="text-[11px] text-white/45">
        A new quote appears at midnight (local time). All quotes are original to Cofus.
      </p>
    </div>
  );
}

/* ─── Extras ──────────────────────────────────────────────────────────── */

function ExtrasTab({ theme }: { theme: ThemeDef }) {
  const prefs = useUiStore((s) => s.prefs);
  const updatePrefs = useUiStore((s) => s.updatePrefs);
  const displayName = useMetaStore((s) => s.displayName);
  const setDisplayName = useMetaStore((s) => s.setDisplayName);
  const applyThemeToAll = useAppearanceStore((s) => s.applyThemeToAll);
  const { active: wakeActive } = useWakeLock(prefs.preventSleep);
  const setCheatSheetOpen = useUiStore((s) => s.setCheatSheetOpen);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h3 className="mb-2 text-sm font-semibold text-white/85">Dashboard display name</h3>
        <Input
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="How should Cofus greet you?"
          className="rounded-full border-white/15 bg-white/10 text-white placeholder:text-white/40"
        />
      </div>

      <div className="rounded-2xl bg-white/5 p-4">
        <h3 className="mb-3 text-sm font-semibold text-white/85">Performance &amp; display</h3>
        <SettingRow label="Disable animated themes" hint="Recommended on older devices. Applies after the next theme change.">
          <Switch checked={prefs.disableAnimatedThemes} onCheckedChange={(v) => updatePrefs({ disableAnimatedThemes: v })} />
        </SettingRow>
        <div className="mt-3">
          <SettingRow label="Clear mode" hint="Hide the UI whenever your mouse leaves the window. Bring it back by moving the mouse.">
            <Switch checked={prefs.clearMode} onCheckedChange={(v) => updatePrefs({ clearMode: v })} />
          </SettingRow>
        </div>
        <div className="mt-3">
          <SettingRow label="Prevent sleep" hint="Keep the screen awake while Cofus is open (Wake Lock).">
            <Switch checked={prefs.preventSleep} onCheckedChange={(v) => updatePrefs({ preventSleep: v })} />
          </SettingRow>
          <p className="mt-1 text-[11px] text-white/50">Status: {wakeActive ? "Active" : "Inactive"}</p>
        </div>
      </div>

      <SettingRow label="Default settings tab" hint="Which section opens when you press the gear.">
        <Select value={prefs.defaultSettingsTab} onValueChange={(v) => updatePrefs({ defaultSettingsTab: v })}>
          <SelectTrigger className="w-40 border-white/15 bg-white/10 text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="border-white/15 bg-[#1a1f24] text-white">
            <SelectItem value="recently">Recently opened</SelectItem>
            {TABS.filter((t) => t.id !== "data").map((t) => (
              <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SettingRow>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-white/85">Theme randomizer</h3>
        <div className="flex items-center gap-2">
          <Select value={prefs.themeRandomizer} onValueChange={(v) => updatePrefs({ themeRandomizer: v as typeof prefs.themeRandomizer })}>
            <SelectTrigger className="flex-1 border-white/15 bg-white/10 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-white/15 bg-[#1a1f24] text-white">
              <SelectItem value="off">Disabled</SelectItem>
              <SelectItem value="all">All themes</SelectItem>
              {THEME_CATEGORIES.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="secondary"
            className="shrink-0 rounded-full"
            onClick={() => {
              const pool = prefs.themeRandomizer === "all"
                ? THEMES
                : prefs.themeRandomizer === "off"
                  ? []
                  : THEMES.filter((t) => t.category === prefs.themeRandomizer);
              if (!pool.length) {
                toast("Enable the randomizer first");
                return;
              }
              applyThemeToAll(pool[Math.floor(Math.random() * pool.length)].id);
            }}
          >
            Randomize now
          </Button>
        </div>
      </div>

      <button
        onClick={() => setCheatSheetOpen(true)}
        className="self-start text-sm underline decoration-white/30 underline-offset-4 hover:text-white"
        style={{ color: theme.accent }}
      >
        View keyboard shortcuts (?)
      </button>
    </div>
  );
}

/* ─── Data & About ────────────────────────────────────────────────────────── */

function DataTab({ theme }: { theme: ThemeDef }) {
  const lastBackup = useMetaStore((s) => s.lastAutoBackupDay);
  const fileRef = useRef<HTMLInputElement>(null);
  const [wipeStage, setWipeStage] = useState<0 | 1 | 2>(0);

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-2xl bg-white/5 p-4">
        <h3 className="text-sm font-semibold text-white/85">Your data, your machine</h3>
        <p className="mt-1 text-xs leading-relaxed text-white/55">
          Everything lives in this browser (localStorage + IndexedDB). Nothing is ever sent anywhere.
          A full backup downloads automatically every Sunday — and you can export anytime.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Button variant="secondary" className="flex-1" onClick={() => void exportBackup()}>
            <Download className="mr-2 h-4 w-4" /> Export backup
          </Button>
          <Button variant="secondary" className="flex-1" onClick={() => fileRef.current?.click()}>
            <Upload className="mr-2 h-4 w-4" /> Import backup
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) {
                const ok = await importBackup(f);
                if (ok) setTimeout(() => window.location.reload(), 900);
              }
              e.target.value = "";
            }}
          />
        </div>
        <p className="mt-2 text-[11px] text-white/45">
          Last weekly auto-backup: {lastBackup ?? "none yet (Sundays)"}
        </p>
      </div>

      <div className="rounded-2xl border border-red-400/30 bg-red-400/5 p-4">
        <h3 className="text-sm font-semibold text-red-300">Danger zone</h3>
        <p className="mt-1 text-xs text-white/55">
          Wipe every setting, task, note and stat from this browser. Your Sunday backups are safe on disk.
        </p>
        {wipeStage === 0 && (
          <Button variant="destructive" className="mt-3" onClick={() => setWipeStage(1)}>
            <Trash2 className="mr-2 h-4 w-4" /> Wipe all data
          </Button>
        )}
        {wipeStage === 1 && (
          <div className="mt-3 flex flex-col gap-2">
            <p className="text-xs text-red-200">Really wipe everything? This cannot be undone.</p>
            <div className="flex gap-2">
              <Button variant="destructive" onClick={() => setWipeStage(2)}>
                Yes, continue
              </Button>
              <Button variant="secondary" onClick={() => setWipeStage(0)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
        {wipeStage === 2 && (
          <div className="mt-3 flex flex-col gap-2">
            <p className="text-xs font-semibold text-red-200">Last chance: all tasks, notes, stats and settings will be erased.</p>
            <div className="flex gap-2">
              <Button
                variant="destructive"
                onClick={async () => {
                  await wipeEverything();
                  toast.success("Everything wiped", { description: "Reloading for a clean start." });
                  setTimeout(() => window.location.reload(), 800);
                }}
              >
                Erase everything
              </Button>
              <Button variant="secondary" onClick={() => setWipeStage(0)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-white/5 p-4">
        <h3 className="text-sm font-semibold text-white/85">About</h3>
        <p className="mt-1 text-xs leading-relaxed text-white/55">
          <span className="font-semibold text-white/80">Cofus v1.0</span> — a personal focus dashboard with a
          pomodoro-grade timer suite, tasks, live-synthesized soundscapes, music embeds, deep stats, 24 themes and
          daily quotes. Everything that other tools paywall is free and unlimited here, because it is yours.
        </p>
        <p className="mt-2 text-[11px] text-white/40">
          Keyboard shortcuts: press ? anytime. Timer pauses automatically when you leave the tab — your remaining
          time is frozen exactly where you left it.
        </p>
      </div>
    </div>
  );
}

/* ─── shared bits ─────────────────────────────────────────────────────────── */

function SettingRow({
  label, hint, children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="text-sm text-white/90">{label}</div>
        {hint && <p className="mt-0.5 text-[11px] leading-snug text-white/50">{hint}</p>}
      </div>
      <div className="shrink-0 pt-0.5">{children}</div>
    </div>
  );
}
