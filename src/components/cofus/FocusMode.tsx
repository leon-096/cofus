"use client";
import { useEffect, useRef, useState } from "react";
import {
  Play, Pause, RotateCcw, PictureInPicture2, SkipForward, Square, ChevronDown, Link2, X,
} from "lucide-react";
import { useTimerStore, segmentDuration } from "@/lib/stores/timer";
import { useTasksStore } from "@/lib/stores/tasks";
import { useUiStore } from "@/lib/stores/ui";
import { logTaskCompletion } from "@/lib/stats";
import { useTimerEngine, TASK_PROMPT_EVENT } from "@/hooks/useTimerEngine";
import { usePipTimer } from "@/hooks/usePip";
import TimerDisplay from "./TimerDisplay";
import type { SegmentKind, ThemeDef } from "@/lib/types";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function FocusMode({ theme }: { theme: ThemeDef }) {
  const settings = useTimerStore((s) => s.settings);
  const segment = useTimerStore((s) => s.segment);
  const focusDoneInCycle = useTimerStore((s) => s.focusDoneInCycle);
  const label = useTimerStore((s) => s.label);
  const recentLabels = useTimerStore((s) => s.recentLabels);
  const setLabel = useTimerStore((s) => s.setLabel);
  const setSegment = useTimerStore((s) => s.setSegment);

  const engine = useTimerEngine();
  const pip = usePipTimer(engine.displayMs, engine.running);
  const [resetOpen, setResetOpen] = useState(false);
  const [taskPromptOpen, setTaskPromptOpen] = useState(false);
  const [recentsOpen, setRecentsOpen] = useState(false);
  const recentsRef = useRef<HTMLDivElement>(null);

  // task prompt dialog (task-timer link)
  useEffect(() => {
    const onPrompt = () => setTaskPromptOpen(true);
    window.addEventListener(TASK_PROMPT_EVENT, onPrompt);
    return () => window.removeEventListener(TASK_PROMPT_EVENT, onPrompt);
  }, []);

  // close recents on outside click
  useEffect(() => {
    if (!recentsOpen) return;
    const onDown = (e: MouseEvent) => {
      if (recentsRef.current && !recentsRef.current.contains(e.target as Node)) setRecentsOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [recentsOpen]);

  const countUp = settings.mode === "stopwatch";
  const hasBreaks = settings.mode === "pomodoro" || settings.mode === "animedoro" || settings.mode === "52-17";
  const showSkip = engine.running && segment !== "focus";
  const linkedTask = useTasksStore((s) => (s.linkedTaskId ? s.tasks.find((t) => t.id === s.linkedTaskId) ?? null : null));

  const tabs: { id: SegmentKind; label: string }[] = hasBreaks
    ? [
        { id: "focus", label: "FOCUS" },
        { id: "shortBreak", label: "SHORT BREAK" },
        { id: "longBreak", label: "LONG BREAK" },
      ]
    : settings.mode === "countdown"
      ? [{ id: "focus", label: "COUNTDOWN" }]
      : [{ id: "focus", label: "STOPWATCH" }];

  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-6 px-4 pb-28">
      {/* focus label */}
      <div className="relative w-full max-w-xl">
        <div className="flex items-center gap-2">
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="What do you want to focus on?"
            aria-label="What do you want to focus on?"
            className="cofus-glass w-full rounded-full px-5 py-2.5 text-center text-sm text-white/95 outline-none placeholder:text-white/50 sm:text-base"
          />
          {recentLabels.length > 0 && (
            <button
              onClick={() => setRecentsOpen((v) => !v)}
              aria-label="Recent focus labels"
              className="cofus-glass flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/70 hover:text-white"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          )}
        </div>
        {recentsOpen && (
          <div ref={recentsRef} className="cofus-glass cofus-panel-enter absolute right-0 top-12 z-20 w-full rounded-2xl p-1.5">
            {recentLabels.map((l) => (
              <button
                key={l}
                onClick={() => {
                  setLabel(l);
                  setRecentsOpen(false);
                }}
                className="block w-full truncate rounded-xl px-3 py-2 text-left text-sm text-white/85 hover:bg-white/10"
              >
                {l}
              </button>
            ))}
          </div>
        )}
        {settings.taskLink && (
          <button
            onClick={() => useUiStore.getState().openSettings("timer")}
            className="mx-auto mt-2 flex items-center gap-1.5 text-xs text-white/60 hover:text-white/90"
          >
            <Link2 className="h-3.5 w-3.5" style={{ color: theme.accent }} />
            {linkedTask && linkedTask.text
              ? `Linked: ${linkedTask.text}`
              : "Task link on — pick a task in the tasks panel"}
          </button>
        )}
      </div>

      {/* mode tabs */}
      {hasBreaks && (
        <div className="cofus-glass flex rounded-full p-1" role="tablist" aria-label="Timer segment">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={segment === t.id}
              onClick={() => setSegment(t.id)}
              className="rounded-full px-4 py-1.5 text-xs font-semibold tracking-wider transition-colors sm:text-sm"
              style={segment === t.id ? { background: theme.accent, color: "#0b0f14" } : { color: "rgba(255,255,255,0.75)" }}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}
      {!hasBreaks && (
        <div className="cofus-glass flex rounded-full p-1" role="tablist" aria-label="Timer mode">
          {tabs.map((t) => (
            <span
              key={t.id}
              role="tab"
              aria-selected="true"
              className="rounded-full px-4 py-1.5 text-xs font-semibold tracking-wider sm:text-sm"
              style={{ background: theme.accent, color: "#0b0f14" }}
            >
              {t.label}
            </span>
          ))}
        </div>
      )}

      {/* tally dots */}
      {hasBreaks && (
        <div className="flex items-center gap-2" aria-label={`Tally: ${focusDoneInCycle} of ${Math.max(2, settings.roundCount)} focus rounds done`}>
          {Array.from({ length: Math.max(2, Math.min(8, settings.roundCount)) }).map((_, i) => (
            <span
              key={i}
              className="h-2.5 w-2.5 rounded-full transition-colors"
              style={{
                background: i < focusDoneInCycle ? theme.accent : "rgba(255,255,255,0.22)",
              }}
            />
          ))}
        </div>
      )}

      {/* the timer */}
      <TimerDisplay
        displayMs={engine.displayMs}
        countUp={countUp}
        style={settings.timerStyle}
        font={settings.timerFont}
        showNumeric={settings.showNumericTimer}
        progress={engine.progress}
        accent={theme.accent}
        running={engine.running}
      />

      {/* controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={engine.toggle}
          aria-label={engine.running ? "Pause timer" : "Start timer"}
          className="flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
          style={{ background: theme.accent, color: "#0b0f14" }}
        >
          {engine.running ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 translate-x-0.5" />}
        </button>
        <button
          onClick={() => setResetOpen(true)}
          aria-label="Reset timer"
          className="cofus-glass flex h-12 w-12 items-center justify-center rounded-full text-white/80 hover:text-white"
        >
          <RotateCcw className="h-5 w-5" />
        </button>
        {pip.supported && (
          <button
            onClick={pip.toggle}
            aria-label="Picture-in-picture timer"
            className="cofus-glass flex h-12 w-12 items-center justify-center rounded-full text-white/80 hover:text-white"
            style={pip.open ? { color: theme.accent } : undefined}
          >
            <PictureInPicture2 className="h-5 w-5" />
          </button>
        )}
        {showSkip && (
          <button
            onClick={engine.skip}
            className="cofus-glass flex h-12 items-center gap-2 rounded-full px-4 text-sm font-medium text-white/85 hover:text-white"
          >
            <SkipForward className="h-4 w-4" /> Skip
          </button>
        )}
        {engine.running && (
          <button
            onClick={engine.endSession}
            className="cofus-glass flex h-12 items-center gap-2 rounded-full px-4 text-sm font-medium text-white/85 hover:text-white"
          >
            <Square className="h-4 w-4" /> End session
          </button>
        )}
      </div>

      {/* reset dialog */}
      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent className="cofus-glass border-white/15 text-white [&>button]:text-white/70">
          <DialogHeader>
            <DialogTitle>Reset the timer</DialogTitle>
            <DialogDescription className="text-white/70">
              Would you like to reset your current timer, or the full cycle? A full cycle logs your elapsed focus
              time as a partial session.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => {
                engine.resetCurrent();
                setResetOpen(false);
              }}
            >
              Reset current timer
            </Button>
            <Button
              className="flex-1"
              style={{ background: theme.accent, color: "#0b0f14" }}
              onClick={() => {
                engine.resetFullCycle();
                setResetOpen(false);
              }}
            >
              Reset full cycle
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* task prompt dialog */}
      <Dialog open={taskPromptOpen} onOpenChange={setTaskPromptOpen}>
        <DialogContent className="cofus-glass border-white/15 text-white [&>button]:text-white/70">
          <DialogHeader>
            <DialogTitle>Mark task done?</DialogTitle>
            <DialogDescription className="text-white/70">
              {linkedTask && linkedTask.text
                ? `You focused with "${linkedTask.text}" linked. Check it off?`
                : "Your linked task is waiting."}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setTaskPromptOpen(false)}
            >
              <X className="mr-1 h-4 w-4" /> Not yet
            </Button>
            <Button
              className="flex-1"
              style={{ background: theme.accent, color: "#0b0f14" }}
              onClick={() => {
                const tstore = useTasksStore.getState();
                const linked = tstore.linkedTaskId;
                const task = linked ? tstore.tasks.find((t) => t.id === linked) : null;
                if (linked && task && !task.done) {
                  tstore.toggleDone(linked);
                  logTaskCompletion(useTimerStore.getState().settings.mode);
                }
                setTaskPromptOpen(false);
              }}
            >
              Mark done
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

// keep the duration helper referenced for potential future inline computations
void segmentDuration;
