// The temporary database: one record in the browser's IndexedDB.
import { addAnalytics } from "./analytics-data";
import { addRandomFeed } from "./random-feed";
import { createSeed } from "./seed";
import type { State } from "./types";

// Raise the version number when the shape of State changes: old demo data is then replaced.
const DB_NAME = "nepsconnect-demo";
const KEY = "state-v2";
const STORE = "kv";

let connection: Promise<IDBDatabase> | null = null;

function open() {
  connection ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return connection;
}

/**
 * Reads the stored state (seeding it the first time), applies `change` and saves the result,
 * all in one transaction so two open tabs cannot overwrite each other.
 */
export async function transact(change?: (state: State) => void): Promise<State> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const request = store.get(KEY);
    let state: State;
    request.onsuccess = () => {
      try {
        state = (request.result as State | undefined) ?? createSeed();
        // Also gives data saved before the long feed existed its posts, keeping the rest.
        addRandomFeed(state);
        addAnalytics(state);
        // Older notifications pointed into the feed. Posts now have a page of their own.
        for (const n of state.notifications) n.href = n.href.replace("/feed#", "/posts/");
        change?.(state);
        store.put(state, KEY);
      } catch (error) {
        tx.abort();
        reject(error);
      }
    };
    tx.oncomplete = () => resolve(state);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
