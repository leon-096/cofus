"use client";
import { ListChecks, AudioLines, NotebookPen } from "lucide-react";
import { useUiStore } from "@/lib/stores/ui";
import TasksPanel from "./TasksPanel";
import SoundsPanel from "./SoundsPanel";
import NotepadPanel from "./NotepadPanel";
import type { ThemeDef } from "@/lib/types";

export default function BottomDock({ theme }: { theme: ThemeDef }) {
  const panel = useUiStore((s) => s.panel);
  const setPanel = useUiStore((s) => s.setPanel);
  const togglePanel = useUiStore((s) => s.togglePanel);

  const buttons = [
    { id: "tasks" as const, icon: ListChecks, label: "Tasks" },
    { id: "sounds" as const, icon: AudioLines, label: "Sounds & music" },
    { id: "notes" as const, icon: NotebookPen, label: "Notepad" },
  ];

  return (
    <>
      {panel && (
        <div
          className="fixed inset-0 z-30"
          onClick={() => setPanel(null)}
          aria-hidden="true"
        />
      )}
      <div className="fixed bottom-5 left-5 z-40 flex items-center gap-2">
        {buttons.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => togglePanel(id)}
            aria-label={label}
            aria-pressed={panel === id}
            title={label}
            className="cofus-glass flex h-12 w-12 items-center justify-center rounded-2xl text-white/85 transition-transform hover:scale-105"
            style={panel === id ? { color: theme.accent, borderColor: theme.accent } : undefined}
          >
            <Icon className="h-5 w-5" />
          </button>
        ))}
      </div>

      {panel === "tasks" && (
        <div className="cofus-glass cofus-panel-enter cofus-scroll fixed bottom-[4.5rem] left-5 z-40 max-h-[min(70vh,560px)] w-[min(92vw,360px)] overflow-y-auto rounded-3xl p-4">
          <TasksPanel theme={theme} />
        </div>
      )}
      {panel === "sounds" && (
        <div className="cofus-glass cofus-panel-enter cofus-scroll fixed bottom-[4.5rem] left-5 z-40 max-h-[min(74vh,600px)] w-[min(92vw,380px)] overflow-y-auto rounded-3xl p-4">
          <SoundsPanel theme={theme} />
        </div>
      )}
      {panel === "notes" && (
        <div className="cofus-glass cofus-panel-enter cofus-scroll fixed bottom-[4.5rem] left-5 z-40 max-h-[min(74vh,600px)] w-[min(92vw,380px)] overflow-y-auto rounded-3xl p-4">
          <NotepadPanel theme={theme} />
        </div>
      )}
    </>
  );
}
