"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { transact } from "./db";
import { hasDue, runDue } from "./simulate";
import type { State, User } from "./types";

interface Store {
  /** null until the browser database has been read. */
  state: State | null;
  /** Saves a change. Resolves once the new state is in place. */
  run: (change: (state: State) => void) => Promise<void>;
  error: string | null;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [channel, setChannel] = useState<BroadcastChannel | null>(null);

  const fail = useCallback((cause: unknown) => {
    console.error(cause);
    const full = cause instanceof DOMException && cause.name === "QuotaExceededError";
    setError(
      full
        ? "Your browser has no room left for the demo data. Remove some images or reset the demo."
        : "The demo database could not be used. Check that your browser allows site storage.",
    );
  }, []);

  const run = useCallback(
    (change: (s: State) => void) =>
      transact(change).then((next) => {
        setState(next);
        setError(null);
        channel?.postMessage("changed");
      }, fail),
    [channel, fail],
  );

  useEffect(() => {
    const updates = new BroadcastChannel("nepsconnect-demo");
    const reload = () => transact().then(setState, fail);
    updates.onmessage = reload;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the channel only exists in a browser
    setChannel(updates);
    void reload();
    return () => updates.close();
  }, [fail]);

  const waiting = Boolean(state?.pending.length);
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => {
      if (state && hasDue(state)) void run((s) => runDue(s));
    }, 1000);
    return () => clearInterval(timer);
  }, [state, waiting, run]);

  return <StoreContext value={{ state, run, error }}>{children}</StoreContext>;
}

export function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error("StoreProvider is missing");
  return store;
}

export interface Session {
  s: State;
  me: User;
  run: Store["run"];
}

export const currentUser = (state: State | null) =>
  state?.users.find((u) => u.id === state.sessionUserId) ?? null;
