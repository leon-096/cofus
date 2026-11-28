import { createJSONStorage, type StateStorage } from "zustand/middleware";

/** SSR-safe localStorage wrapper for zustand persist. */
const storage: StateStorage = {
  getItem: (name) => {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // storage full / blocked — app keeps working in-memory
    }
  },
  removeItem: (name) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(name);
    } catch {
      // ignore
    }
  },
};

export const persistStorage = createJSONStorage(() => storage);

export const COFUS_KEYS = {
  timer: "cofus_timer",
  ui: "cofus_ui",
  tasks: "cofus_tasks",
  notes: "cofus_notes",
  appearance: "cofus_appearance",
  meta: "cofus_meta",
} as const;

/** Every key Cofus owns — used by export and the danger zone. */
export function allCofusLocalStorageKeys(): string[] {
  return Object.values(COFUS_KEYS);
}
