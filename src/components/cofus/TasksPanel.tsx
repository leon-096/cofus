"use client";
import { useEffect, useRef, useState } from "react";
import {
  DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors,
} from "@dnd-kit/core";
import {
  SortableContext, verticalListSortingStrategy, useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical, MoreVertical, Plus, Trash2, Copy, GitBranch, Link2, Link2Off, Check,
} from "lucide-react";
import { useTasksStore } from "@/lib/stores/tasks";
import { useTimerStore } from "@/lib/stores/timer";
import { logTaskCompletion } from "@/lib/stats";
import type { Task, ThemeDef } from "@/lib/types";

export default function TasksPanel({ theme }: { theme: ThemeDef }) {
  const tasks = useTasksStore((s) => s.tasks);
  const linkedTaskId = useTasksStore((s) => s.linkedTaskId);
  const addTask = useTasksStore((s) => s.addTask);
  const reorder = useTasksStore((s) => s.reorder);
  const setLinkedTask = useTasksStore((s) => s.setLinkedTask);
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const onDragEnd = (e: { active: { id: unknown }; over: { id: unknown } | null }) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = tasks.findIndex((t) => t.id === active.id);
    const to = tasks.findIndex((t) => t.id === over.id);
    reorder(from, to);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-white/70">Tasks</h2>
        <span className="text-xs text-white/50">
          {tasks.filter((t) => t.done).length}/{tasks.length} done
        </span>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          <ul className="flex flex-col gap-2">
            {tasks.map((task) => (
              <TaskRow key={task.id} task={task} theme={theme} focusOnMount={task.id === focusTaskId} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>

      <button
        onClick={() => setFocusTaskId(addTask())}
        className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-white/25 py-2.5 text-sm text-white/75 hover:border-white/50 hover:text-white"
      >
        <Plus className="h-4 w-4" /> Add task
      </button>

      {linkedTaskId && (
        <button
          onClick={() => setLinkedTask(null)}
          className="mx-auto flex items-center gap-1.5 text-xs text-white/60 hover:text-white"
        >
          <Link2Off className="h-3.5 w-3.5" /> Unlink timer task
        </button>
      )}
    </div>
  );
}

function TaskRow({ task, theme, focusOnMount }: { task: Task; theme: ThemeDef; focusOnMount?: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });
  const setText = useTasksStore((s) => s.setText);
  const toggleDone = useTasksStore((s) => s.toggleDone);
  const removeTask = useTasksStore((s) => s.removeTask);
  const duplicateTask = useTasksStore((s) => s.duplicateTask);
  const addSubtask = useTasksStore((s) => s.addSubtask);
  const toggleSubtask = useTasksStore((s) => s.toggleSubtask);
  const setSubtaskText = useTasksStore((s) => s.setSubtaskText);
  const removeSubtask = useTasksStore((s) => s.removeSubtask);
  const setLinkedTask = useTasksStore((s) => s.setLinkedTask);
  const linkedTaskId = useTasksStore((s) => s.linkedTaskId);
  const [menuOpen, setMenuOpen] = useState(false);
  const [addingSub, setAddingSub] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusOnMount) inputRef.current?.focus();
  }, [focusOnMount]);

  const isLinked = linkedTaskId === task.id;

  const check = () => {
    const wasDone = task.done;
    toggleDone(task.id);
    if (!wasDone) logTaskCompletion(useTimerStore.getState().settings.mode);
  };

  return (
    <li
      ref={setNodeRef}
      className="rounded-2xl bg-white/5 p-2 transition-colors hover:bg-white/10"
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
        ...(isLinked ? { boxShadow: `inset 0 0 0 1px ${theme.accent}` } : {}),
      }}
    >
      <div className="flex items-center gap-2">
        <button
          {...attributes}
          {...listeners}
          aria-label="Drag to reorder"
          className="cursor-grab touch-none p-1 text-white/40 hover:text-white/80 active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <button
          onClick={check}
          aria-label={task.done ? "Mark task not done" : "Mark task done"}
          aria-pressed={task.done}
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border"
          style={task.done ? { background: theme.accent, borderColor: theme.accent, color: "#0b0f14" } : { borderColor: "rgba(255,255,255,0.4)" }}
        >
          {task.done && <Check className="h-3.5 w-3.5" />}
        </button>
        <input
          ref={inputRef}
          value={task.text}
          onChange={(e) => setText(task.id, e.target.value)}
          placeholder="Type your priority"
          aria-label="Task text"
          className="min-w-0 flex-1 bg-transparent text-sm text-white/95 outline-none placeholder:text-white/40"
        />
        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Task actions"
            aria-expanded={menuOpen}
            className="p-1 text-white/50 hover:text-white"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
          {menuOpen && (
            <div className="cofus-glass absolute right-0 top-7 z-30 w-44 rounded-xl p-1 text-sm">
              <MenuItem icon={GitBranch} label="Add subtask" onClick={() => { setAddingSub(true); setMenuOpen(false); }} />
              <MenuItem
                icon={Link2}
                label={isLinked ? "Unlink from timer" : "Link to timer"}
                onClick={() => { setLinkedTask(isLinked ? null : task.id); setMenuOpen(false); }}
              />
              <MenuItem icon={Copy} label="Duplicate" onClick={() => { duplicateTask(task.id); setMenuOpen(false); }} />
              <MenuItem icon={Trash2} label="Delete task" danger onClick={() => { removeTask(task.id); setMenuOpen(false); }} />
            </div>
          )}
        </div>
      </div>

      {task.subtasks.length > 0 && (
        <ul className="ml-8 mt-1 flex flex-col gap-1">
          {task.subtasks.map((sub) => (
            <li key={sub.id} className="flex items-center gap-2">
              <button
                onClick={() => toggleSubtask(task.id, sub.id)}
                aria-label="Toggle subtask"
                aria-pressed={sub.done}
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                style={sub.done ? { background: theme.accent, borderColor: theme.accent, color: "#0b0f14" } : { borderColor: "rgba(255,255,255,0.35)" }}
              >
                {sub.done && <Check className="h-2.5 w-2.5" />}
              </button>
              <input
                value={sub.text}
                onChange={(e) => setSubtaskText(task.id, sub.id, e.target.value)}
                placeholder="Subtask"
                aria-label="Subtask text"
                className={`min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-white/35 ${sub.done ? "text-white/45 line-through" : "text-white/80"}`}
              />
              <button onClick={() => removeSubtask(task.id, sub.id)} aria-label="Delete subtask" className="text-white/35 hover:text-white/80">
                <Trash2 className="h-3 w-3" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {addingSub && (
        <SubtaskInput
          onSubmit={(text) => {
            if (text) addSubtask(task.id, text);
            setAddingSub(false);
          }}
          onCancel={() => setAddingSub(false)}
        />
      )}
    </li>
  );
}

function SubtaskInput({ onSubmit, onCancel }: { onSubmit: (t: string) => void; onCancel: () => void }) {
  const [val, setVal] = useState("");
  return (
    <div className="ml-8 mt-1 flex items-center gap-2">
      <input
        autoFocus
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSubmit(val.trim());
          if (e.key === "Escape") onCancel();
        }}
        placeholder="Subtask name, Enter to add"
        className="w-full rounded-lg bg-white/10 px-2 py-1 text-xs text-white/90 outline-none placeholder:text-white/40"
      />
      <button onClick={() => onSubmit(val.trim())} aria-label="Confirm subtask" className="text-white/60 hover:text-white">
        <Check className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function MenuItem({
  icon: Icon, label, onClick, danger,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10 ${danger ? "text-red-300" : "text-white/85"}`}
    >
      <Icon className="h-3.5 w-3.5" /> {label}
    </button>
  );
}
