import type { MusicFavorite } from "./types";
import { ulid } from "./ulid";

/**
 * Parse a pasted Spotify / YouTube / SoundCloud link into an embeddable URL.
 * Returns null when the link is not recognized — callers surface a friendly error.
 */
export function parseMusicUrl(raw: string): { embedUrl: string; provider: MusicFavorite["provider"] } | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "");

  // Spotify — open.spotify.com/<type>/<id> (also spotify.link shorteners can't be resolved safely; reject)
  if (host === "open.spotify.com") {
    const parts = url.pathname.split("/").filter(Boolean); // e.g. ["playlist","abc"]
    if (parts.length >= 2 && ["track", "album", "playlist", "episode", "show"].includes(parts[0])) {
      const id = parts[1].split("?")[0];
      const type = parts[0];
      if (/^[A-Za-z0-9]{16,30}$/.test(id)) {
        let path = `${type}/${id}`;
        if (type === "show") path = `episode/${id}`;
        return { embedUrl: `https://open.spotify.com/embed/${path}`, provider: "spotify" };
      }
    }
    return null;
  }

  // YouTube
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    const list = url.searchParams.get("list");
    const v = url.searchParams.get("v");
    if (url.pathname === "/watch" && v && /^[\w-]{6,20}$/.test(v)) {
      return {
        embedUrl: `https://www.youtube-nocookie.com/embed/${v}?autoplay=0&rel=0`,
        provider: "youtube",
      };
    }
    if (url.pathname.startsWith("/playlist") && list && /^[\w-]{10,60}$/.test(list)) {
      return {
        embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${list}`,
        provider: "youtube",
      };
    }
    const shortish = url.pathname.match(/^\/(shorts|embed)\/([\w-]{6,20})/);
    if (shortish) {
      return {
        embedUrl: `https://www.youtube-nocookie.com/embed/${shortish[2]}?autoplay=0&rel=0`,
        provider: "youtube",
      };
    }
    return null;
  }
  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0];
    if (/^[\w-]{6,20}$/.test(id)) {
      return { embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=0&rel=0`, provider: "youtube" };
    }
    return null;
  }

  // SoundCloud — use their widget player; path-based embeds are valid for track/playlist URLs
  if (host === "soundcloud.com" || host === "m.soundcloud.com") {
    const path = url.pathname.replace(/\/$/, "");
    if (path.split("/").length >= 2) {
      const q = encodeURIComponent(`https://soundcloud.com${path}`);
      return {
        embedUrl: `https://w.soundcloud.com/player/?url=${q}&color=%23a855f7&auto_play=false&hide_related=true&show_comments=false&show_user=true`,
        provider: "soundcloud",
      };
    }
    return null;
  }

  return null;
}

export function makeFavorite(url: string, embedUrl: string, provider: MusicFavorite["provider"], title: string): MusicFavorite {
  return { id: ulid(), url, embedUrl, provider, title, addedAt: Date.now() };
}

export function suggestTitle(provider: MusicFavorite["provider"], url: string): string {
  try {
    const u = new URL(url);
    if (provider === "spotify") {
      const parts = u.pathname.split("/").filter(Boolean);
      if (parts.length >= 2) return `Spotify ${parts[0]}`;
    }
    if (provider === "youtube") return "YouTube playlist";
    if (provider === "soundcloud") return "SoundCloud set";
  } catch {
    // fall through
  }
  return "My playlist";
}

/** Detect whether a YouTube link should be used as a looping video background. */
export function parseVideoId(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "");
  if (host === "youtu.be") {
    const id = url.pathname.slice(1).split("/")[0];
    return /^[\w-]{6,20}$/.test(id) ? id : null;
  }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    const v = url.searchParams.get("v");
    if (v && /^[\w-]{6,20}$/.test(v)) return v;
    const shorts = url.pathname.match(/^\/(shorts|embed)\/([\w-]{6,20})/);
    if (shorts) return shorts[2];
  }
  return null;
}

export function videoEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&mute=1&controls=0&loop=1&playlist=${videoId}&modestbranding=1&playsinline=1&rel=0`;
}
