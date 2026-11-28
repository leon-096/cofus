"use client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useUiStore } from "@/lib/stores/ui";

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: "Space", action: "Start / pause the timer" },
  { keys: "R", action: "Open timer settings" },
  { keys: "F", action: "Toggle fullscreen" },
  { keys: "1 / 2 / 3", action: "Switch to Home / Focus / Ambient" },
  { keys: "T", action: "Toggle the tasks panel" },
  { keys: "S", action: "Toggle sounds & music" },
  { keys: "N", action: "Toggle the notepad" },
  { keys: "?", action: "Show this cheat sheet" },
  { keys: "Esc", action: "Close dialogs" },
];

export default function CheatSheetModal() {
  const open = useUiStore((s) => s.cheatSheetOpen);
  const setOpen = useUiStore((s) => s.setCheatSheetOpen);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="cofus-glass border-white/15 text-white [&>button]:text-white/70">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription className="text-white/60">
            Shortcuts pause while you are typing in any field.
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-1.5 text-sm">
          {SHORTCUTS.map((s) => (
            <li key={s.keys} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2">
              <span className="text-white/85">{s.action}</span>
              <kbd className="rounded-lg border border-white/20 bg-white/10 px-2 py-0.5 text-xs font-semibold text-white/90">
                {s.keys}
              </kbd>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
