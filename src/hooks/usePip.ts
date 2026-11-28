"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTimerStore, segmentDuration } from "@/lib/stores/timer";
import { useTasksStore, getLinkedTask } from "@/lib/stores/tasks";

const DOC_PIP = "documentPictureInPicture";

type PipWindow = Window & {
  documentPictureInPicture?: {
    requestWindow: (opts: { width?: number; height?: number }) => Promise<Window>;
  };
};

/**
 * Picture-in-Picture timer window (Document PiP, Chromium).
 * Renders a tiny self-contained view: label, time, play/pause, end, current task.
 * Gracefully reports unsupported browsers.
 */
export function usePipTimer(displayMs: number, running: boolean): {
  supported: boolean;
  open: boolean;
  toggle: () => void;
} {
  const supported = typeof window !== "undefined" && DOC_PIP in window;
  const [open, setOpen] = useState(false);
  const pipWindowRef = useRef<PipWindow extends never ? never : Window | null>(null);
  const updateRef = useRef<(() => void) | null>(null);

  const close = useCallback(() => {
    updateRef.current = null;
    const w = pipWindowRef.current;
    pipWindowRef.current = null;
    setOpen(false);
    try {
      w?.close();
    } catch {
      // already closed
    }
  }, []);

  const toggle = useCallback(() => {
    if (pipWindowRef.current) {
      close();
      return;
    }
    if (!supported) return;
    void (async () => {
      try {
        const api = (window as unknown as PipWindow).documentPictureInPicture!;
        const w = await api.requestWindow({ width: 340, height: 220 });
        pipWindowRef.current = w;
        setOpen(true);

        const doc = w.document;
        doc.body.style.cssText =
          "margin:0;font-family:system-ui,sans-serif;background:#0b0f14;color:#f4f6f8;display:flex;align-items:center;justify-content:center;";
        doc.body.innerHTML = `
          <div style="text-align:center;padding:16px;width:100%">
            <div id="pip-label" style="font-size:11px;letter-spacing:2px;text-transform:uppercase;opacity:.7">FOCUS</div>
            <div id="pip-time" style="font-size:44px;font-weight:600;font-variant-numeric:tabular-nums;margin:6px 0">--:--</div>
            <div id="pip-task" style="font-size:12px;opacity:.75;min-height:16px;margin-bottom:10px"></div>
            <div style="display:flex;gap:10px;justify-content:center">
              <button id="pip-toggle" style="padding:8px 18px;border-radius:999px;border:none;background:#a855f7;color:white;font-weight:600;cursor:pointer">Pause</button>
              <button id="pip-end" style="padding:8px 18px;border-radius:999px;border:1px solid #ffffff44;background:transparent;color:#f4f6f8;font-weight:600;cursor:pointer">End</button>
            </div>
          </div>`;

        doc.getElementById("pip-toggle")!.addEventListener("click", () => {
          const st = useTimerStore.getState();
          if (st.running) st.pause();
          else st.start();
        });
        doc.getElementById("pip-end")!.addEventListener("click", () => {
          const st = useTimerStore.getState();
          st.resetFullCycle();
        });

        const fmt = (ms: number) => {
          const total = Math.max(0, Math.floor(ms / 1000));
          const m = Math.floor(total / 60);
          const s = total % 60;
          return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
        };

        const update = () => {
          if (!pipWindowRef.current) return;
          const st = useTimerStore.getState();
          const display =
            st.settings.mode === "stopwatch"
              ? st.stopwatchMs + (st.running && st.runStartedAt ? Date.now() - st.runStartedAt : 0)
              : st.running && st.endAt
                ? Math.max(0, st.endAt - Date.now())
                : st.remainingMs;
          const label = st.segment === "focus" ? "FOCUS" : st.segment === "shortBreak" ? "SHORT BREAK" : "LONG BREAK";
          const task = getLinkedTask();
          const timeEl = doc.getElementById("pip-time");
          const labelEl = doc.getElementById("pip-label");
          const taskEl = doc.getElementById("pip-task");
          const toggleEl = doc.getElementById("pip-toggle");
          if (timeEl) timeEl.textContent = fmt(display);
          if (labelEl) labelEl.textContent = label;
          if (taskEl) taskEl.textContent = task && !task.done && task.text ? task.text : "";
          if (toggleEl) toggleEl.textContent = st.running ? "Pause" : "Play";
        };
        updateRef.current = update;
        update();
        const id = w.setInterval(update, 500);
        w.addEventListener("pagehide", () => {
          w.clearInterval(id);
          pipWindowRef.current = null;
          setOpen(false);
        });
      } catch {
        // user closed the picker or the API refused — stay graceful
      }
    })();
  }, [close, supported]);

  // keep a copy of segmentDuration referenced for future PiP tweaks
  void segmentDuration;

  useEffect(() => {
    return () => {
      if (pipWindowRef.current) close();
    };
  }, [close]);

  // displayMs/running kept in deps so the callback closure stays honest for callers
  useEffect(() => {
    void displayMs;
    void running;
  }, [displayMs, running]);

  return { supported, open, toggle };
}
