# cofus

A calm, local-first focus dashboard. Pomodoro-grade timer suite, unlimited tasks, live-synthesized
soundscapes, music embeds, deep stats, 28 themes and daily quotes — everything free, everything on
your device.

## Features

- **3 dashboard modes** — Home (clock + greeting), Focus (timer), Ambient (distraction-free mini widget)
- **6 timer modes** — Pomodoro (25/5/10), Countdown, Stopwatch, Animedoro (40/10), 52/17, Ultradian (90/20)
- **28 themes, 8 with photographic scenes** — bundled nature photos (forest, countryside morning & night,
  reef, safari sunset, lake path, fall park) rendered sharp and dimmed — no blur, never harsh, on phone
  and laptop alike
- **6 timer styles** — digits, flip clock, progress bar, gauge, dot-matrix, pie
- **22 soundscapes** — synthesized live with Web Audio (rain, ocean, cafe, fireplace, binaural beats...)
  - zero audio files, works offline forever
- **Music** — paste Spotify / YouTube / SoundCloud links, plus YouTube video backgrounds;
  tracks keep playing when panels close or the timer starts, with a floating now-playing pill
  (pause / stop) at the app root
- **Tasks** — unlimited slots, subtasks, drag-reorder, optional task-timer link
- **Stats** — IndexedDB history, Today → All Time tabs, streaks, goal-based focus score, charts
- **28 handcrafted themes** — gradients, scenic, nature, urban, interior, animated (CSS + bundled photos)
- **Daily quotes** — 60 original quotes in 4 categories, midnight rotation
- **Extras** — notepad (multi-note), clear mode, wake lock, theme randomizer, Picture-in-Picture timer,
  browser notifications, keyboard shortcuts (`?` shows the cheat sheet)
- **PWA** — installable, offline-capable (network-first service worker)
- **Bulletproof timer** — drift-free timestamp math, pauses and freezes the instant you leave the tab,
  resumes exactly where you stopped, survives reloads and crashes (≤5s checkpoint granularity)

## Data & privacy

Everything lives in your browser: settings/tasks/notes in localStorage, focus history in IndexedDB
(`CofusStats`). No accounts, no servers, no analytics. A full JSON backup downloads automatically
every Sunday; export/import anytime in Settings → Data & About.

## Verified end-to-end

Every feature is exercised in a real browser (Chromium, automated E2E): onboarding, all 6 timer
modes incl. start/pause/resume/reset/skip/end and mid-run persistence, the full completion pipeline
(confetti, toast, tally, streak, auto-start break, task-link prompt), all 6 timer styles, all 22
soundscapes layered simultaneously, all 28 themes, per-mode themes, image & video backgrounds,
tasks (add/edit/complete/reorder/duplicate/subtasks/drag), notes, export/import/factory wipe,
stats charts, every keyboard shortcut, and reload persistence — zero console errors, clean
TypeScript, clean ESLint.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · shadcn/ui · Zustand (persisted) ·
canvas-confetti · dnd-kit. Fonts are self-hosted via `next/font` — no runtime CDN dependency.

## Run it

```bash
bun install            # or: npm install / pnpm install
bun run dev            # development server on :3000
bun run fetch-scenes   # one-time: download the 8 photographic theme scenes
bun run lint           # eslint
```

The scene photos live in `public/scenes/` and are downloaded once by
`fetch-scenes` (free stock photos, CC0 / CC-BY / CC-BY-SA, credits inside
`scripts/fetch-scenes.mjs`). Without them every scenic theme still works —
it just shows its hand-crafted gradient layer.

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| Space | Start / pause timer |
| 1 / 2 / 3 | Home / Focus / Ambient |
| T / S / N | Tasks / Sounds / Notepad panels |
| R | Timer settings |
| F | Fullscreen |
| ? | Cheat sheet |

## Project layout

```
src/
├── app/                 # single-route dashboard (page.tsx → components/cofus)
├── components/cofus/    # dashboard UI (modes, panels, settings drawer, timer styles)
├── hooks/               # timer engine, keyboard, backup, PiP, wake lock, greeting...
└── lib/
    ├── audio/           # Web Audio synthesis engine (22 sounds, 5 alarms)
    ├── stores/          # Zustand stores (persisted, SSR-safe)
    └── ...              # stats math, themes, quotes, ULID, IndexedDB wrapper
```
