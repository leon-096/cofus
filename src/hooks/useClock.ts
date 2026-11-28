"use client";
import { useEffect, useState } from "react";
import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** Re-renders once per second while the page is visible. */
export function useClock(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/**
 * True after first client render — gates persisted-store UI to avoid hydration
 * mismatches. Uses useSyncExternalStore so the server snapshot is `false`.
 */
export function useHasMounted(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
