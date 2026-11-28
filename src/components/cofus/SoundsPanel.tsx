"use client";
import { useEffect, useState } from "react";
import { Play, Square, Plus, Trash2, Music4 } from "lucide-react";
import { SOUNDS, SOUND_CATEGORIES, soundEngine } from "@/lib/audio/engine";
import { useMetaStore } from "@/lib/stores/meta";
import { useAppearanceStore } from "@/lib/stores/appearance";
import { parseMusicUrl, parseVideoId, videoEmbedUrl, makeFavorite, suggestTitle } from "@/lib/music";
import { toast } from "sonner";
import type { SoundCategory, ThemeDef } from "@/lib/types";

export default function SoundsPanel({ theme }: { theme: ThemeDef }) {
  const [tab, setTab] = useState<"sounds" | "music">("sounds");
  return (
    <div className="flex flex-col gap-3">
      <div className="cofus-glass flex rounded-full p-1" role="tablist" aria-label="Sounds or music">
        <button
          role="tab"
          aria-selected={tab === "sounds"}
          onClick={() => setTab("sounds")}
          className="flex-1 rounded-full px-3 py-1.5 text-xs font-semibold tracking-wider"
          style={tab === "sounds" ? { background: theme.accent, color: "#0b0f14" } : { color: "rgba(255,255,255,0.75)" }}
        >
          SOUNDS
        </button>
        <button
          role="tab"
          aria-selected={tab === "music"}
          onClick={() => setTab("music")}
          className="flex-1 rounded-full px-3 py-1.5 text-xs font-semibold tracking-wider"
          style={tab === "music" ? { background: theme.accent, color: "#0b0f14" } : { color: "rgba(255,255,255,0.75)" }}
        >
          MY MUSIC
        </button>
      </div>
      {tab === "sounds" ? <SoundList theme={theme} /> : <MusicList theme={theme} />}
    </div>
  );
}

function SoundList({ theme }: { theme: ThemeDef }) {
  const [category, setCategory] = useState<SoundCategory>("all");
  const [active, setActive] = useState<string[]>([]);
  const volumes = useMetaStore((s) => s.soundVolumes);
  const setSoundVolume = useMetaStore((s) => s.setSoundVolume);

  useEffect(() => {
    return () => soundEngine.stopAll();
  }, []);

  const list = SOUNDS.filter((s) => category === "all" || s.category === category);

  const vol = (id: string) => volumes[id] ?? 0.5;

  const toggle = (id: string) => {
    const isOn = soundEngine.toggle(id, vol(id));
    setActive(soundEngine.activeIds());
    if (isOn) void soundEngine; // context resumed by user gesture
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {SOUND_CATEGORIES.map((c) => (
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

      <ul className="flex flex-col gap-1.5">
        {list.map((sound) => {
          const on = active.includes(sound.id);
          return (
            <li key={sound.id} className={`rounded-2xl p-2 transition-colors ${on ? "bg-white/12" : "bg-white/5 hover:bg-white/10"}`}>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => toggle(sound.id)}
                  aria-label={`${on ? "Stop" : "Play"} ${sound.name}`}
                  aria-pressed={on}
                  title={sound.hint}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={on ? { background: theme.accent, color: "#0b0f14" } : { background: "rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.85)" }}
                >
                  <Music4 className="h-4 w-4" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-white/90">{sound.name}</div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={vol(sound.id)}
                    aria-label={`${sound.name} volume`}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setSoundVolume(sound.id, v);
                      soundEngine.setVolume(sound.id, v);
                    }}
                    className="mt-1 w-full accent-white/80"
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-center text-[11px] text-white/45">Layer as many sounds as you like. All audio is generated live.</p>
    </div>
  );
}

function MusicList({ theme }: { theme: ThemeDef }) {
  const favorites = useAppearanceStore((s) => s.videoFavorites);
  const addVideoFavorite = useAppearanceStore((s) => s.addVideoFavorite);
  const removeVideoFavorite = useAppearanceStore((s) => s.removeVideoFavorite);
  const setAppliedVideo = useAppearanceStore((s) => s.setAppliedVideo);
  const [url, setUrl] = useState("");
  const [nowPlaying, setNowPlaying] = useState<string | null>(null);

  const add = () => {
    const parsed = parseMusicUrl(url);
    if (!parsed) {
      toast.error("Unrecognized link", {
        description: "Paste a Spotify, YouTube or SoundCloud track/playlist URL.",
      });
      return;
    }
    // YouTube links double as video-background candidates
    const videoId = parseVideoId(url);
    addVideoFavorite(
      makeFavorite(url, parsed.embedUrl, parsed.provider, suggestTitle(parsed.provider, url)),
    );
    if (videoId) {
      setAppliedVideo(videoEmbedUrl(videoId));
      toast.success("Video background applied", { description: "Also added to My Music. Change it anytime in Settings → Themes." });
    } else {
      toast.success("Added to My Music");
    }
    setUrl("");
  };

  const remove = (id: string) => {
    const fav = favorites.find((f) => f.id === id);
    removeVideoFavorite(id);
    if (fav && nowPlaying === fav.embedUrl) setNowPlaying(null);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder="Paste Spotify / YouTube / SoundCloud link"
          aria-label="Music link"
          className="w-full rounded-full bg-white/10 px-4 py-2 text-sm text-white/95 outline-none placeholder:text-white/40"
        />
        <button
          onClick={add}
          aria-label="Add music link"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
          style={{ background: theme.accent }}
        >
          <Plus className="h-4 w-4 text-white" />
        </button>
      </div>

      {favorites.length === 0 ? (
        <p className="py-6 text-center text-xs text-white/50">
          Nothing here yet. Paste a link above — playlists, albums, tracks, even lo-fi live streams.
          YouTube links can also become animated video backgrounds.
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {favorites.map((fav) => (
            <li key={fav.id} className="flex items-center gap-2 rounded-2xl bg-white/5 p-2">
              <button
                onClick={() => setNowPlaying(fav.embedUrl)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white/85"
                aria-label={`Play ${fav.title}`}
              >
                <Play className="h-3.5 w-3.5" />
              </button>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm text-white/90">{fav.title}</div>
                <div className="text-[11px] capitalize text-white/45">{fav.provider}</div>
              </div>
              <button onClick={() => remove(fav.id)} aria-label="Remove" className="text-white/40 hover:text-white/80">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {nowPlaying && (
        <div className="overflow-hidden rounded-2xl">
          <iframe
            src={nowPlaying}
            className="h-[180px] w-full border-0"
            allow="autoplay; encrypted-media; clipboard-write"
            title="Music player"
          />
          <button
            onClick={() => setNowPlaying(null)}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 py-1.5 text-xs text-white/75 hover:text-white"
          >
            <Square className="h-3 w-3" /> Stop
          </button>
        </div>
      )}
    </div>
  );
}
