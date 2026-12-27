"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { markNotificationsRead } from "../actions";
import type { Session } from "../store";
import { card, Empty, muted, SignedIn, timeAgo, Title, UserAvatar } from "../ui";

function Notifications({ s, me, run }: Session) {
  const items = s.notifications
    .filter((n) => n.userId === me.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Title
        action={
          items.some((n) => !n.read) && (
            <Button size="sm" variant="outline" onClick={() => run(markNotificationsRead())}>
              Mark all as read
            </Button>
          )
        }
      >
        Notifications
      </Title>
      {items.length === 0 && <Empty>Nothing yet.</Empty>}
      <ul className="space-y-2">
        {items.map((n) => {
          const actor = s.users.find((u) => u.id === n.actorId)!;
          return (
            <li key={n.id}>
              <Link
                href={n.href}
                onClick={() => run(markNotificationsRead(n.id))}
                className={cn(
                  card,
                  "flex items-center gap-3 hover:bg-muted",
                  !n.read && "bg-muted",
                )}
              >
                <UserAvatar user={actor} />
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{actor.name}</span> {n.text}
                  <span className={cn(muted, "block")}>{timeAgo(n.createdAt)}</span>
                </span>
                {!n.read && <span className="sr-only">Unread</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export const NotificationsScreen = () => (
  <SignedIn>{(session) => <Notifications {...session} />}</SignedIn>
);
