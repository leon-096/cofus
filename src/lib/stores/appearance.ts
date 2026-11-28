"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AppearanceState, MusicFavorite } from "@/lib/types";
import { DEFAULT_THEME_ID } from "@/lib/themes";
import { persistStorage, COFUS_KEYS } from "./persist";

interface AppearanceStore extends AppearanceState {
  setThemeForMode: (mode: "home" | "focus" | "ambient", themeId: string) => void;
  applyThemeToAll: (themeId: string) => void;
  setCustomBg: (dataUrl: string | null, mode: string | null) => void;
  addVideoFavorite: (fav: MusicFavorite) => void;
  removeVideoFavorite: (id: string) => void;
  setAppliedVideo: (embedUrl: string | null) => void;
  replaceAll: (s: Partial<AppearanceState>) => void;
}

/** Identify a video URL by its embed id so playback variants match their base embed. */
function videoKey(url: string | null): string | null {
  if (!url) return null;
  const m = url.match(/embed\/([^?/]+)/);
  return m ? m[1] : url;
}

export const useAppearanceStore = create<AppearanceStore>()(
  persist(
    (set) => ({
      themeHome: DEFAULT_THEME_ID,
      themeFocus: DEFAULT_THEME_ID,
      themeAmbient: DEFAULT_THEME_ID,
      customBg: null,
      customBgMode: null,
      videoFavorites: [],
      appliedVideo: null,

      setThemeForMode: (mode, themeId) =>
        set(mode === "home" ? { themeHome: themeId } : mode === "focus" ? { themeFocus: themeId } : { themeAmbient: themeId }),
      applyThemeToAll: (themeId) => set({ themeHome: themeId, themeFocus: themeId, themeAmbient: themeId }),
      setCustomBg: (dataUrl, mode) => set({ customBg: dataUrl, customBgMode: mode }),
      addVideoFavorite: (fav) => set((st) => ({ videoFavorites: [fav, ...st.videoFavorites].slice(0, 20) })),
      removeVideoFavorite: (id) =>
        set((st) => {
          const removed = st.videoFavorites.find((v) => v.id === id);
          return {
            videoFavorites: st.videoFavorites.filter((v) => v.id !== id),
            // the applied URL may be a playback variant (autoplay/mute params) of the
            // favorite's base embed URL — compare by video identity, not exact string
            appliedVideo:
              removed && videoKey(st.appliedVideo) === videoKey(removed.embedUrl) ? null : st.appliedVideo,
          };
        }),
      setAppliedVideo: (embedUrl) => set({ appliedVideo: embedUrl }),
      replaceAll: (s) => set(s),
    }),
    { name: COFUS_KEYS.appearance, storage: persistStorage },
  ),
);

export function themeIdForMode(st: AppearanceState, mode: "home" | "focus" | "ambient"): string {
  return mode === "home" ? st.themeHome : mode === "focus" ? st.themeFocus : st.themeAmbient;
}
