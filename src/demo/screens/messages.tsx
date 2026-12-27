"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { markConversationRead, newId, sendMessage, startConversation } from "../actions";
import { canMessage, connectionIds, hidden } from "../select";
import type { Session } from "../store";
import { card, Empty, muted, Select, SignedIn, timeAgo, Title, UserAvatar } from "../ui";

function Thread({ s, me, run, id }: Session & { id: string }) {
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const conversation = s.conversations.find((c) => c.id === id && c.memberIds.includes(me.id));
  const other = s.users.find((u) => u.id !== me.id && conversation?.memberIds.includes(u.id));
  const messages = s.messages.filter((m) => m.conversationId === id);
  const unread = messages.some((m) => m.senderId !== me.id && !m.read);
  const typing = s.pending.some((p) => p.kind === "reply" && p.conversationId === id);

  useEffect(() => {
    if (unread) run(markConversationRead(id));
  }, [unread, id, run]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, typing]);

  if (!other) return <Empty>This conversation does not exist.</Empty>;

  return (
    <section className={`${card} flex h-[65vh] flex-col gap-3`}>
      <div className="flex items-center gap-3 border-b pb-3">
        <Link href="/messages" className="text-sm underline md:hidden">
          Back
        </Link>
        <UserAvatar user={other} size={32} />
        <Link href={`/in/${other.username}`} className="font-medium hover:underline">
          {other.name}
        </Link>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto" role="log">
        {messages.map((m) => (
          <div key={m.id} className={cn("flex", m.senderId === me.id && "justify-end")}>
            <div
              className={cn(
                "max-w-[80%] rounded-2xl px-3 py-2 text-sm break-words",
                m.senderId === me.id ? "bg-primary text-primary-foreground" : "bg-muted",
              )}
            >
              <p>{m.text}</p>
              <p className="text-[0.65rem] opacity-70">{timeAgo(m.createdAt)}</p>
            </div>
          </div>
        ))}
        {typing && <p className={muted}>{other.name} is typing…</p>}
        <div ref={end} />
      </div>
      {canMessage(s, me.id, other.id) ? (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(sendMessage(id, text));
            setText("");
          }}
        >
          <Input
            aria-label={`Message ${other.name}`}
            placeholder="Write a message…"
            value={text}
            maxLength={2000}
            onChange={(e) => setText(e.target.value)}
          />
          <Button type="submit" disabled={!text.trim()}>
            Send
          </Button>
        </form>
      ) : (
        <Empty>You can only message your connections.</Empty>
      )}
    </section>
  );
}

function Messages(session: Session) {
  const { s, me, run } = session;
  const router = useRouter();
  const { id } = useParams<{ id?: string }>();

  const last = (conversationId: string) =>
    s.messages.filter((m) => m.conversationId === conversationId).at(-1);
  const threads = s.conversations
    .filter((c) => c.memberIds.includes(me.id))
    .map((c) => ({
      id: c.id,
      other: s.users.find((u) => u.id !== me.id && c.memberIds.includes(u.id))!,
      last: last(c.id),
    }))
    .filter((t) => !hidden(s, me.id, t.other.id))
    .sort((a, b) => (b.last?.createdAt ?? "9").localeCompare(a.last?.createdAt ?? "9"));

  const connections = connectionIds(s, me.id);
  const fresh = s.users.filter(
    (u) => connections.has(u.id) && !threads.some((t) => t.other.id === u.id),
  );

  return (
    <div className="space-y-4">
      <Title>Messages</Title>
      <p className={muted}>Demo: the other people reply automatically.</p>
      <div className="grid gap-4 md:grid-cols-[18rem_1fr]">
        <div className={cn("space-y-3", id && "hidden md:block")}>
          {fresh.length > 0 && (
            <Select
              aria-label="Start a new conversation"
              value=""
              onChange={async (e) => {
                const conversationId = newId();
                await run(startConversation(e.target.value, conversationId));
                router.push(`/messages/${conversationId}`);
              }}
            >
              <option value="">New message to…</option>
              {fresh.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </Select>
          )}
          {threads.length === 0 && <Empty>No conversations yet.</Empty>}
          <ul className="space-y-1">
            {threads.map((t) => {
              const unread = s.messages.filter(
                (m) => m.conversationId === t.id && m.senderId !== me.id && !m.read,
              ).length;
              return (
                <li key={t.id}>
                  <Link
                    href={`/messages/${t.id}`}
                    aria-current={t.id === id ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-lg p-2 hover:bg-muted",
                      t.id === id && "bg-muted",
                    )}
                  >
                    <UserAvatar user={t.other} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{t.other.name}</span>
                      <span className={cn(muted, "block truncate")}>
                        {t.last?.text ?? "No messages yet"}
                      </span>
                    </span>
                    {unread > 0 && (
                      <span className="rounded-full bg-destructive px-1.5 text-xs text-white">
                        {unread}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
        {id ? (
          <Thread key={id} id={id} {...session} />
        ) : (
          <p className={cn(muted, "hidden md:block")}>Choose a conversation.</p>
        )}
      </div>
    </div>
  );
}

export const MessagesScreen = () => <SignedIn>{(session) => <Messages {...session} />}</SignedIn>;
