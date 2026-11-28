"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Note } from "@/lib/types";
import { ulid } from "@/lib/ulid";
import { persistStorage, COFUS_KEYS } from "./persist";

interface NotesState {
  notes: Note[];
  activeNoteId: string | null;

  addNote: () => string;
  setTitle: (id: string, title: string) => void;
  setBody: (id: string, body: string) => void;
  removeNote: (id: string) => void;
  setActive: (id: string) => void;
  replaceAll: (notes: Note[]) => void;
}

export const useNotesStore = create<NotesState>()(
  persist(
    (set) => ({
      notes: [],
      activeNoteId: null,

      addNote: () => {
        const id = ulid();
        set((st) => ({
          notes: [{ id, title: "", body: "", updatedAt: Date.now() }, ...st.notes],
          activeNoteId: id,
        }));
        return id;
      },
      setTitle: (id, title) =>
        set((st) => ({
          notes: st.notes.map((n) => (n.id === id ? { ...n, title: title.slice(0, 80), updatedAt: Date.now() } : n)),
        })),
      setBody: (id, body) =>
        set((st) => ({
          notes: st.notes.map((n) => (n.id === id ? { ...n, body: body.slice(0, 50000), updatedAt: Date.now() } : n)),
        })),
      removeNote: (id) =>
        set((st) => {
          const notes = st.notes.filter((n) => n.id !== id);
          return { notes, activeNoteId: st.activeNoteId === id ? (notes[0]?.id ?? null) : st.activeNoteId };
        }),
      setActive: (id) => set({ activeNoteId: id }),
      replaceAll: (notes) => set({ notes, activeNoteId: notes[0]?.id ?? null }),
    }),
    { name: COFUS_KEYS.notes, storage: persistStorage },
  ),
);
