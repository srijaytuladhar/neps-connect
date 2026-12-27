"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { postStats } from "../analytics-data";
import { hidden } from "../select";
import type { Session } from "../store";
import type { State, User } from "../types";
import { card, Empty, muted, PersonRow, SignedIn, timeAgo, Title } from "../ui";

/** How many viewers are named without Premium. */
const FREE_VIEWERS = 3;

export function viewersOf(s: State, userId: string) {
  return (s.profileViews ?? [])
    .filter((v) => v.userId === userId && !hidden(s, userId, v.viewerId))
    .sort((a, b) => b.at.localeCompare(a.at));
}

/** The latest viewers. The rest are only counted: their names are never put on the page. */
export function ProfileViewers({ s, me }: { s: State; me: User }) {
  const [asked, setAsked] = useState(false);
  const views = viewersOf(s, me.id);
  const locked = Math.max(0, views.length - FREE_VIEWERS);

  return (
    <div className="space-y-4">
      {views.length === 0 && <Empty>Nobody has viewed your profile yet.</Empty>}
      {views.slice(0, FREE_VIEWERS).map((view) => {
        const viewer = s.users.find((u) => u.id === view.viewerId)!;
        return (
          <PersonRow
            key={viewer.id}
            user={viewer}
            extra={<p className={muted}>Viewed {timeAgo(view.at)}</p>}
          />
        );
      })}
      {locked > 0 && (
        <>
          <div aria-hidden className="space-y-4 blur-[3px] select-none">
            {Array.from({ length: Math.min(locked, 3) }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="size-10 rounded-full bg-muted" />
                <div className="space-y-2">
                  <div className="h-3 w-36 rounded bg-muted" />
                  <div className="h-3 w-52 rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
            <Lock aria-hidden className="size-4" />
            <p className="min-w-0 flex-1 basis-40 text-sm">
              {locked} more {locked === 1 ? "viewer is" : "viewers are"} hidden. See everyone with
              Premium.
            </p>
            <Button size="sm" onClick={() => setAsked(true)}>
              Unlock with Premium
            </Button>
            {asked && (
              <p role="status" className={`${muted} w-full`}>
                Premium cannot be bought in this demo yet.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

const number = new Intl.NumberFormat("en-IN");

function Stats({ items }: { items: [string, number][] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-lg border p-3">
          <dt className={muted}>{label}</dt>
          <dd className="text-2xl font-semibold">{number.format(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

function Analytics({ s, me }: Session) {
  const posts = s.posts
    .filter((p) => p.authorId === me.id && !p.repostOf)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((post) => ({ post, stats: postStats(s, post) }));
  const total = (key: keyof (typeof posts)[number]["stats"]) =>
    posts.reduce((sum, p) => sum + p.stats[key], 0);
  const items = (get: typeof total): [string, number][] => [
    ["Impressions", get("impressions")],
    ["People reached", get("reach")],
    ["Reactions", get("reactions")],
    ["Comments", get("comments")],
    ["Reposts", get("reposts")],
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Title>Analytics</Title>
      <p className={muted}>
        Demo: viewers, impressions and reach are sample figures. Reactions, comments and reposts are
        counted from the demo data.
      </p>

      <section className={`${card} space-y-4`}>
        <h2 className="text-lg font-medium">
          Who viewed your profile ({viewersOf(s, me.id).length})
        </h2>
        <ProfileViewers s={s} me={me} />
      </section>

      <section className={`${card} space-y-3`}>
        <h2 className="text-lg font-medium">All your posts</h2>
        <Stats items={items(total)} />
        <p className={muted}>
          Impressions count every time a post was shown. People reached counts each person once.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Post by post</h2>
        {posts.length === 0 && <Empty>Write a post to see how it does.</Empty>}
        {posts.map(({ post, stats }) => (
          <article key={post.id} className={`${card} space-y-3`}>
            <Link href={`/posts/${post.id}`} className="block hover:underline">
              <span className="line-clamp-2 break-words">{post.text || "Picture post"}</span>
              <span className={muted}>{timeAgo(post.createdAt)}</span>
            </Link>
            <Stats items={items((key) => stats[key])} />
          </article>
        ))}
      </section>
    </div>
  );
}

export const AnalyticsScreen = () => <SignedIn>{(x) => <Analytics {...x} />}</SignedIn>;
