// Tiny pub/sub between the timer engine, panels and the settings drawer.
export const STATS_CHANGED_EVENT = "cofus:stats-changed";
export const TASK_PROMPT_EVENT = "cofus:task-prompt";
export const SET_MODE_EVENT = "cofus:set-mode";

export function emitStatsChanged(): void {
  window.dispatchEvent(new CustomEvent(STATS_CHANGED_EVENT));
}
