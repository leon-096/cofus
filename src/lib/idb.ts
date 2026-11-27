// Tiny promise-based IndexedDB wrapper for Cofus stats.
// Database "CofusStats" v1, one store "events" keyed by id, with a "day" index.
import type { StatEvent } from "./types";

const DB_NAME = "CofusStats";
const DB_VERSION = 1;
const STORE = "events";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB unavailable"));
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: "id" });
          store.createIndex("day", "day", { unique: false });
          store.createIndex("ts", "ts", { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("IDB open failed"));
    });
  }
  return dbPromise;
}

async function tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IDB request failed"));
  });
}

export async function addEvent(ev: StatEvent): Promise<void> {
  try {
    await tx("readwrite", (s) => s.put(ev));
  } catch {
    // stats must never break the timer
  }
}

export async function addEvents(evs: StatEvent[]): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction(STORE, "readwrite");
      const store = t.objectStore(STORE);
      for (const ev of evs) store.put(ev);
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error ?? new Error("IDB bulk failed"));
    });
  } catch {
    // ignore
  }
}

export async function getAllEvents(): Promise<StatEvent[]> {
  try {
    const rows = await tx<StatEvent[]>("readonly", (s) => s.getAll());
    return rows ?? [];
  } catch {
    return [];
  }
}

export async function clearEvents(): Promise<void> {
  try {
    await tx("readwrite", (s) => s.clear());
  } catch {
    // ignore
  }
}

/** Load events once per page session and keep serving from memory. */
let cache: StatEvent[] | null = null;
let loaded = false;

export async function ensureEvents(): Promise<StatEvent[]> {
  if (!loaded) {
    cache = await getAllEvents();
    loaded = true;
  }
  return cache ?? [];
}

export function pushToCache(ev: StatEvent): void {
  if (cache) cache.push(ev);
}

export function invalidateCache(): void {
  cache = null;
  loaded = false;
}
