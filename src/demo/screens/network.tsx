"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  acceptRequest,
  block,
  newId,
  removeConnection,
  sendRequest,
  startConversation,
  unblock,
} from "../actions";
import { hidden, mutualCount, standing } from "../select";
import type { Session } from "../store";
import type { User } from "../types";
import { card, ConfirmButton, Empty, muted, PersonRow, SignedIn, Title } from "../ui";

export function ConnectionButtons({ s, me, run, user }: Session & { user: User }) {
  const router = useRouter();
  const relation = standing(s, me.id, user.id);

  async function message() {
    const existing = s.conversations.find(
      (c) => c.memberIds.includes(me.id) && c.memberIds.includes(user.id),
    );
    const id = existing?.id ?? newId();
    if (!existing) await run(startConversation(user.id, id));
    router.push(`/messages/${id}`);
  }

  if (relation === "self" || relation === "blockedBy") return null;
  if (relation === "blocked")
    return (
      <Button size="sm" variant="outline" onClick={() => run(unblock(user.id))}>
        Unblock
      </Button>
    );

  return (
    <>
      {relation === "none" && (
        <Button size="sm" onClick={() => run(sendRequest(user.id))}>
          Connect
        </Button>
      )}
      {relation === "outgoing" && (
        <Button size="sm" variant="outline" onClick={() => run(removeConnection(user.id))}>
          Withdraw request
        </Button>
      )}
      {relation === "incoming" && (
        <>
          <Button size="sm" onClick={() => run(acceptRequest(user.id))}>
            Accept
          </Button>
          <Button size="sm" variant="outline" onClick={() => run(removeConnection(user.id))}>
            Reject
          </Button>
        </>
      )}
      {relation === "connected" && (
        <>
          <Button size="sm" variant="outline" onClick={message}>
            Message
          </Button>
          <ConfirmButton onConfirm={() => run(removeConnection(user.id))}>Remove</ConfirmButton>
        </>
      )}
      <ConfirmButton onConfirm={() => run(block(user.id))}>Block</ConfirmButton>
    </>
  );
}

function Network(session: Session) {
  const { s, me } = session;
  const [query, setQuery] = useState("");
  const others = s.users.filter((u) => u.id !== me.id);
  const visible = others.filter((u) => !hidden(s, me.id, u.id));
  const by = (relation: string) => visible.filter((u) => standing(s, me.id, u.id) === relation);
  const blocked = others.filter((u) => standing(s, me.id, u.id) === "blocked");
  const needle = query.trim().toLowerCase();

  const list = (title: string, users: User[], empty?: string) => (
    <section className={`${card} space-y-4`}>
      <h2 className="text-lg font-medium">{title}</h2>
      {users.length === 0 && <Empty>{empty}</Empty>}
      {users.map((user) => {
        const mutual = mutualCount(s, me.id, user.id);
        return (
          <PersonRow
            key={user.id}
            user={user}
            extra={mutual > 0 && <p className={muted}>{mutual} mutual</p>}
          >
            <ConnectionButtons {...session} user={user} />
          </PersonRow>
        );
      })}
    </section>
  );

  const incoming = by("incoming");
  const sent = by("outgoing");
  const connected = by("connected");

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Title>My network</Title>
      <Input
        type="search"
        aria-label="Find people by name or headline"
        placeholder="Find people by name or headline"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {needle ? (
        list(
          "Search results",
          visible.filter((u) => `${u.name} ${u.headline}`.toLowerCase().includes(needle)),
          "Nobody matches that search.",
        )
      ) : (
        <>
          {incoming.length > 0 && list(`Requests to you (${incoming.length})`, incoming)}
          {list(`Connections (${connected.length})`, connected, "No connections yet.")}
          {sent.length > 0 && list(`Requests you sent (${sent.length})`, sent)}
          {list("People to connect with", by("none"), "No suggestions right now.")}
          {blocked.length > 0 && list("Blocked people", blocked)}
        </>
      )}
    </div>
  );
}

export const NetworkScreen = () => <SignedIn>{(session) => <Network {...session} />}</SignedIn>;
