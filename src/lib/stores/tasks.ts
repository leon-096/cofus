"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Task } from "@/lib/types";
import { ulid } from "@/lib/ulid";
import { persistStorage, COFUS_KEYS } from "./persist";

interface TasksState {
  tasks: Task[];
  /** id of the task currently linked to the timer (task-timer link) */
  linkedTaskId: string | null;

  addTask: (text?: string) => string;
  setText: (id: string, text: string) => void;
  toggleDone: (id: string) => void;
  removeTask: (id: string) => void;
  duplicateTask: (id: string) => void;
  addSubtask: (taskId: string, text?: string) => void;
  setSubtaskText: (taskId: string, subId: string, text: string) => void;
  toggleSubtask: (taskId: string, subId: string) => void;
  removeSubtask: (taskId: string, subId: string) => void;
  reorder: (from: number, to: number) => void;
  setLinkedTask: (id: string | null) => void;
  replaceAll: (tasks: Task[]) => void;
}

export const useTasksStore = create<TasksState>()(
  persist(
    (set, get) => ({
      tasks: [],
      linkedTaskId: null,

      addTask: (text) => {
        const id = ulid();
        set((st) => ({
          tasks: [...st.tasks, { id, text: text ?? "", done: false, subtasks: [], createdAt: Date.now() }],
        }));
        return id;
      },
      setText: (id, text) =>
        set((st) => ({
          tasks: st.tasks.map((t) => (t.id === id ? { ...t, text: text.slice(0, 200) } : t)),
        })),
      toggleDone: (id) =>
        set((st) => ({
          tasks: st.tasks.map((t) =>
            t.id === id
              ? { ...t, done: !t.done, subtasks: t.done ? t.subtasks : t.subtasks.map((s) => ({ ...s, done: t.done ? false : s.done })) }
              : t,
          ),
        })),
      removeTask: (id) =>
        set((st) => ({
          tasks: st.tasks.filter((t) => t.id !== id),
          linkedTaskId: st.linkedTaskId === id ? null : st.linkedTaskId,
        })),
      duplicateTask: (id) =>
        set((st) => {
          const idx = st.tasks.findIndex((t) => t.id === id);
          if (idx === -1) return st;
          const copy: Task = {
            ...st.tasks[idx],
            id: ulid(),
            text: `${st.tasks[idx].text} (copy)`.trim(),
            done: false,
            subtasks: st.tasks[idx].subtasks.map((s) => ({ ...s, id: ulid(), done: false })),
            createdAt: Date.now(),
          };
          const next = [...st.tasks];
          next.splice(idx + 1, 0, copy);
          return { tasks: next };
        }),
      addSubtask: (taskId, text) =>
        set((st) => ({
          tasks: st.tasks.map((t) =>
            t.id === taskId
              ? { ...t, subtasks: [...t.subtasks, { id: ulid(), text: text ?? "", done: false }] }
              : t,
          ),
        })),
      setSubtaskText: (taskId, subId, text) =>
        set((st) => ({
          tasks: st.tasks.map((t) =>
            t.id === taskId
              ? { ...t, subtasks: t.subtasks.map((s) => (s.id === subId ? { ...s, text: text.slice(0, 200) } : s)) }
              : t,
          ),
        })),
      toggleSubtask: (taskId, subId) =>
        set((st) => ({
          tasks: st.tasks.map((t) =>
            t.id === taskId
              ? { ...t, subtasks: t.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s)) }
              : t,
          ),
        })),
      removeSubtask: (taskId, subId) =>
        set((st) => ({
          tasks: st.tasks.map((t) =>
            t.id === taskId ? { ...t, subtasks: t.subtasks.filter((s) => s.id !== subId) } : t,
          ),
        })),
      reorder: (from, to) =>
        set((st) => {
          if (from === to || from < 0 || to < 0 || from >= st.tasks.length || to >= st.tasks.length) return st;
          const next = [...st.tasks];
          const [moved] = next.splice(from, 1);
          next.splice(to, 0, moved);
          return { tasks: next };
        }),
      setLinkedTask: (id) => set({ linkedTaskId: id }),
      replaceAll: (tasks) => set({ tasks, linkedTaskId: null }),
    }),
    { name: COFUS_KEYS.tasks, storage: persistStorage },
  ),
);

/** Helper for reading outside React. */
export function getLinkedTask(): Task | null {
  const { tasks, linkedTaskId } = useTasksStore.getState();
  return tasks.find((t) => t.id === linkedTaskId) ?? null;
}
