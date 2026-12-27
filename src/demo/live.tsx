"use client";

// Things that happen while you watch: new posts arrive, and new notifications pop up.
import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { markNotificationsRead, publishRandomPost } from "./actions";
import { chime, unlockSound } from "./sound";
import { currentUser, useStore } from "./store";
import { card, UserAvatar } from "./ui";

/** Seconds until the next post: one of these, picked at random. */
const DELAYS = [5, 20, 60];
const TOAST_MS = 6000;

export function Live() {
  const { state, run } = useStore();
  const me = currentUser(state);
  const myId = me?.id;
  const [openedAt] = useState(() => new Date().toISOString());
  const [dismissed, setDismissed] = useState("");

  useEffect(() => {
    if (!myId) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const seconds = DELAYS[Math.floor(Math.random() * DELAYS.length)]!;
      timer = setTimeout(() => {
        // Nothing piles up in tabs nobody is looking at.
        if (!document.hidden) void run(publishRandomPost());
        schedule();
      }, seconds * 1000);
    };
    schedule();
    return () => clearTimeout(timer);
  }, [myId, run]);

  // The newest unread notification that arrived since the page was opened.
  const latest = state?.notifications.findLast(
    (n) => n.userId === myId && !n.read && n.createdAt > openedAt,
  );
  const shown = latest && latest.id !== dismissed ? latest : null;
  const shownId = shown?.id;

  useEffect(() => {
    if (!shownId) return;
    const timer = setTimeout(() => setDismissed(shownId), TOAST_MS);
    return () => clearTimeout(timer);
  }, [shownId]);

  useEffect(() => {
    window.addEventListener("pointerdown", unlockSound);
    window.addEventListener("keydown", unlockSound);
    return () => {
      window.removeEventListener("pointerdown", unlockSound);
      window.removeEventListener("keydown", unlockSound);
    };
  }, []);

  // Chime once for each new notification or incoming message.
  const mine = new Set(
    state?.conversations.filter((c) => myId && c.memberIds.includes(myId)).map((c) => c.id),
  );
  const newest = [
    ...(state?.notifications.filter((n) => n.userId === myId) ?? []),
    ...(state?.messages.filter((m) => mine.has(m.conversationId) && m.senderId !== myId) ?? []),
  ].reduce((latest, item) => (item.createdAt > latest ? item.createdAt : latest), openedAt);
  const heard = useRef(openedAt);

  useEffect(() => {
    if (newest <= heard.current) return;
    heard.current = newest;
    chime();
  }, [newest]);

  const actor = shown && state?.users.find((u) => u.id === shown.actorId);

  return (
    <div role="status" className="fixed right-4 bottom-4 left-4 z-50 sm:left-auto sm:w-80">
      {shown && actor && (
        <div
          key={shown.id}
          className={`${card} flex animate-in items-center gap-3 shadow-lg fade-in slide-in-from-bottom-4`}
        >
          <Link
            href={shown.href}
            onClick={() => {
              setDismissed(shown.id);
              void run(markNotificationsRead(shown.id));
            }}
            className="flex min-w-0 flex-1 items-center gap-3"
          >
            <UserAvatar user={actor} />
            <span className="min-w-0 text-sm">
              <span className="font-medium">{actor.name}</span> {shown.text}
            </span>
          </Link>
          <button
            type="button"
            aria-label="Dismiss notification"
            className="rounded p-1 hover:bg-muted"
            onClick={() => setDismissed(shown.id)}
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
