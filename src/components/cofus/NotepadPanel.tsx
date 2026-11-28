"use client";
import { useMemo, useState } from "react";
import { Plus, Trash2, FileText } from "lucide-react";
import { useNotesStore } from "@/lib/stores/notes";
import type { ThemeDef } from "@/lib/types";

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export default function NotepadPanel({ theme }: { theme: ThemeDef }) {
  const notes = useNotesStore((s) => s.notes);
  const activeNoteId = useNotesStore((s) => s.activeNoteId);
  const addNote = useNotesStore((s) => s.addNote);
  const setTitle = useNotesStore((s) => s.setTitle);
  const setBody = useNotesStore((s) => s.setBody);
  const removeNote = useNotesStore((s) => s.removeNote);
  const setActive = useNotesStore((s) => s.setActive);

  const active = notes.find((n) => n.id === activeNoteId) ?? notes[0] ?? null;
  const [showList, setShowList] = useState(false);

  const stats = useMemo(() => {
    if (!active) return { words: 0, chars: 0 };
    return { words: countWords(active.body), chars: active.body.length };
  }, [active]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-white/70">Notepad</h2>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowList((v) => !v)}
            aria-label="Toggle note list"
            aria-expanded={showList}
            className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
          >
            <FileText className="h-4 w-4" />
          </button>
          <button
            onClick={() => addNote()}
            aria-label="New note"
            className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showList && (
        <ul className="flex flex-col gap-1">
          {notes.length === 0 && <li className="px-2 py-1 text-xs text-white/45">No notes yet.</li>}
          {notes.map((n) => (
            <li key={n.id} className="flex items-center gap-2">
              <button
                onClick={() => {
                  setActive(n.id);
                  setShowList(false);
                }}
                className="min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-left text-sm hover:bg-white/10"
                style={active?.id === n.id ? { color: theme.accent } : { color: "rgba(255,255,255,0.85)" }}
              >
                {n.title.trim() || n.body.trim().slice(0, 30) || "Untitled"}
              </button>
              <button onClick={() => removeNote(n.id)} aria-label="Delete note" className="text-white/35 hover:text-white/80">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {active ? (
        <>
          <input
            value={active.title}
            onChange={(e) => setTitle(active.id, e.target.value)}
            placeholder="Note title"
            aria-label="Note title"
            className="w-full rounded-xl bg-white/10 px-3 py-2 text-sm font-medium text-white/95 outline-none placeholder:text-white/40"
          />
          <textarea
            value={active.body}
            onChange={(e) => setBody(active.id, e.target.value)}
            placeholder="Write anything. It saves as you type."
            aria-label="Note body"
            className="cofus-scroll h-52 w-full resize-none rounded-xl bg-white/10 px-3 py-2 text-sm leading-relaxed text-white/90 outline-none placeholder:text-white/40"
          />
          <div className="flex items-center justify-between text-[11px] text-white/50">
            <span>
              {stats.words} words · {stats.chars} characters
            </span>
            <span>Autosaved</span>
          </div>
        </>
      ) : (
        <button
          onClick={() => addNote()}
          className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-white/25 py-3 text-sm text-white/75 hover:border-white/50 hover:text-white"
        >
          <Plus className="h-4 w-4" /> Create your first note
        </button>
      )}
    </div>
  );
}
