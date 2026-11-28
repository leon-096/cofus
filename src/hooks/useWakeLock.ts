"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type WakeLockSentinelLike = {
  released: boolean;
  release: () => Promise<void>;
  addEventListener: (type: string, listener: () => void) => void;
};

/** Screen Wake Lock ("Prevent sleep"). Re-acquires after the page becomes visible again. */
export function useWakeLock(enabled: boolean): { active: boolean; supported: boolean } {
  const [active, setActive] = useState(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);
  const supported = typeof navigator !== "undefined" && "wakeLock" in navigator;

  useEffect(() => {
    if (!supported || !enabled) {
      // release the sentinel; its "release" event listener flips `active` to false
      if (sentinelRef.current && !sentinelRef.current.released) {
        void sentinelRef.current.release();
      }
      sentinelRef.current = null;
      return;
    }
    let cancelled = false;

    const acquire = async () => {
      try {
        const nav = navigator as Navigator & { wakeLock: { request: (t: "screen") => Promise<WakeLockSentinelLike> } };
        const s = await nav.wakeLock.request("screen");
        if (cancelled) {
          void s.release();
          return;
        }
        sentinelRef.current = s;
        s.addEventListener("release", () => setActive(false));
        setActive(true);
      } catch {
        setActive(false);
      }
    };

    const onVisible = () => {
      if (document.visibilityState === "visible" && !sentinelRef.current) void acquire();
    };

    void acquire();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      if (sentinelRef.current && !sentinelRef.current.released) void sentinelRef.current.release();
      sentinelRef.current = null;
    };
  }, [enabled, supported]);

  return { active: active && supported, supported };
}

export function useFullscreen(): { isFullscreen: boolean; toggle: () => void } {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggle = useCallback(() => {
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen();
    } catch {
      // unsupported — ignore
    }
  }, []);

  return { isFullscreen, toggle };
}
