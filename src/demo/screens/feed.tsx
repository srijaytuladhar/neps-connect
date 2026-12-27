"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { addComment, createPost, deleteComment, deletePost, react, repost } from "../actions";
import { readImage } from "../files";
import { connectionIds, hidden } from "../select";
import type { Session } from "../store";
import { REACTIONS, type Post, type ReactionKind } from "../types";
import {
  card,
  ConfirmButton,
  Empty,
  FilePicker,
  muted,
  PersonRow,
  SignedIn,
  timeAgo,
  Title,
  UserAvatar,
} from "../ui";

function Composer({ me, run }: Session) {
  const [text, setText] = useState("");
  const [image, setImage] = useState<string | null>(null);

  return (
    <form
      className={`${card} space-y-3`}
      onSubmit={(e) => {
        e.preventDefault();
        run(createPost(text, image));
        setText("");
        setImage(null);
      }}
    >
      <div className="flex gap-3">
        <UserAvatar user={me} />
        <Textarea
          aria-label="Write a post"
          placeholder="Share an update…"
          value={text}
          maxLength={3000}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      {image && (
        // eslint-disable-next-line @next/next/no-img-element -- a data URL from this browser
        <img src={image} alt="Selected picture" className="max-h-60 rounded-lg" />
      )}
      <div className="flex items-start justify-between gap-2">
        <span className="flex gap-2">
          <FilePicker
            label="Add photo"
            accept="image/*"
            onFile={async (file) => setImage(await readImage(file, 1280))}
          />
          {image && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setImage(null)}>
              Remove photo
            </Button>
          )}
        </span>
        <Button type="submit" disabled={!text.trim() && !image}>
          Post
        </Button>
      </div>
    </form>
  );
}

function PostBody({ post }: { post: Post }) {
  return (
    <>
      <p className="break-words whitespace-pre-wrap">{post.text}</p>
      {post.image && (
        // eslint-disable-next-line @next/next/no-img-element -- a data URL from this browser
        <img
          src={post.image}
          alt="Attached to the post"
          loading="lazy"
          className="max-h-[28rem] w-full rounded-lg object-cover"
        />
      )}
    </>
  );
}

function PostCard({
  post,
  s,
  me,
  run,
  startOpen = false,
}: Session & { post: Post; startOpen?: boolean }) {
  const [comment, setComment] = useState("");
  const [open, setOpen] = useState(startOpen);

  const author = s.users.find((u) => u.id === post.authorId)!;
  // A repost shows, and collects reactions on, the original.
  const original = post.repostOf ? s.posts.find((p) => p.id === post.repostOf) : undefined;
  const shown = original ?? post;
  const originalAuthor = s.users.find((u) => u.id === shown.authorId)!;
  const reactions = s.reactions.filter((r) => r.postId === shown.id);
  const mine = reactions.find((r) => r.userId === me.id)?.kind;
  const comments = s.comments.filter((c) => c.postId === shown.id && !hidden(s, me.id, c.authorId));
  const reposted = s.posts.some((p) => p.repostOf === shown.id && p.authorId === me.id);

  return (
    <article id={post.id} className={`${card} scroll-mt-28 space-y-3`}>
      <PersonRow
        user={author}
        extra={
          <p className={muted}>
            {original ? "Reposted " : ""}
            {timeAgo(post.createdAt)}
          </p>
        }
      >
        {post.authorId === me.id && (
          <ConfirmButton onConfirm={() => run(deletePost(post.id))}>Delete</ConfirmButton>
        )}
      </PersonRow>

      {original ? (
        <div className="space-y-2 rounded-lg border p-3">
          <p className={muted}>
            <Link href={`/in/${originalAuthor.username}`} className="font-medium hover:underline">
              {originalAuthor.name}
            </Link>{" "}
            · {timeAgo(shown.createdAt)}
          </p>
          <PostBody post={shown} />
        </div>
      ) : (
        <PostBody post={post} />
      )}

      {reactions.length > 0 && (
        <p className={muted}>
          {(Object.keys(REACTIONS) as ReactionKind[])
            .map((kind) => {
              const count = reactions.filter((r) => r.kind === kind).length;
              return count ? `${REACTIONS[kind].split(" ")[0]} ${count}` : null;
            })
            .filter(Boolean)
            .join("  ")}
        </p>
      )}

      <div className="flex flex-wrap gap-1 border-t pt-2">
        {(Object.keys(REACTIONS) as ReactionKind[]).map((kind) => (
          <Button
            key={kind}
            size="sm"
            variant={mine === kind ? "secondary" : "ghost"}
            aria-pressed={mine === kind}
            onClick={() => run(react(shown.id, kind))}
          >
            {REACTIONS[kind]}
          </Button>
        ))}
        <Button size="sm" variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
          Comments ({comments.length})
        </Button>
        {shown.authorId !== me.id && (
          <Button
            size="sm"
            variant="ghost"
            disabled={reposted}
            onClick={() => run(repost(post.id))}
          >
            {reposted ? "Reposted" : "Repost"}
          </Button>
        )}
      </div>

      {open && (
        <div className="space-y-3">
          {comments.map((c) => {
            const by = s.users.find((u) => u.id === c.authorId)!;
            return (
              <div key={c.id} className="flex gap-2">
                <UserAvatar user={by} size={28} />
                <div className="min-w-0 flex-1 rounded-lg bg-muted px-3 py-2 text-sm">
                  <p>
                    <Link href={`/in/${by.username}`} className="font-medium hover:underline">
                      {by.name}
                    </Link>{" "}
                    <span className="text-muted-foreground">· {timeAgo(c.createdAt)}</span>
                  </p>
                  <p className="break-words">{c.text}</p>
                </div>
                {c.authorId === me.id && (
                  <ConfirmButton onConfirm={() => run(deleteComment(c.id))}>Delete</ConfirmButton>
                )}
              </div>
            );
          })}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(addComment(shown.id, comment));
              setComment("");
            }}
          >
            <Input
              aria-label="Write a comment"
              placeholder="Write a comment…"
              value={comment}
              maxLength={1000}
              onChange={(e) => setComment(e.target.value)}
            />
            <Button type="submit" disabled={!comment.trim()}>
              Send
            </Button>
          </form>
        </div>
      )}
    </article>
  );
}

/** How many posts are added at a time, and how long the placeholders stay. */
const PAGE = 8;
const DELAY = 900;

const bar = "rounded bg-muted";

function PostSkeletons({ count = 2 }: { count?: number }) {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">Loading posts…</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} aria-hidden className={`${card} animate-pulse space-y-3`}>
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full bg-muted" />
            <div className="space-y-2">
              <div className={`${bar} h-3 w-36`} />
              <div className={`${bar} h-3 w-24`} />
            </div>
          </div>
          <div className={`${bar} h-3 w-full`} />
          <div className={`${bar} h-3 w-2/3`} />
          <div className={`${bar} h-32 w-full`} />
          <div className="flex gap-3 border-t pt-3">
            <div className={`${bar} h-4 w-16`} />
            <div className={`${bar} h-4 w-20`} />
            <div className={`${bar} h-4 w-20`} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Feed(session: Session) {
  const { s, me } = session;
  const network = connectionIds(s, me.id).add(me.id);
  const posts = s.posts
    .filter((p) => network.has(p.authorId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const [count, setCount] = useState(PAGE);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const total = posts.length;

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), DELAY);
    return () => clearTimeout(timer);
  }, []);

  // Fetch the next page when the end of the list comes into view.
  useEffect(() => {
    if (!ready || count >= total || !bottom.current) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting || timer) return;
      setLoading(true);
      timer = setTimeout(() => {
        setCount((n) => n + PAGE);
        setLoading(false);
      }, DELAY);
    });
    observer.observe(bottom.current);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [ready, count, total]);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Title>Feed</Title>
      <Composer {...session} />
      {!ready ? (
        <PostSkeletons count={3} />
      ) : (
        <>
          {total === 0 && <Empty>No posts yet. Write one, or connect with more people.</Empty>}
          {posts.slice(0, count).map((post) => (
            <PostCard key={post.id} post={post} {...session} />
          ))}
          {loading && <PostSkeletons />}
          {count < total ? (
            <div ref={bottom} className="h-px" />
          ) : (
            total > 0 && <p className={`${muted} text-center`}>You are all caught up.</p>
          )}
        </>
      )}
    </div>
  );
}

/** One post on its own, where notifications lead. */
function SinglePost(session: Session) {
  const { s, me } = session;
  const { id } = useParams<{ id: string }>();
  const post = s.posts.find((p) => p.id === id);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/feed" className="text-sm underline">
        Back to feed
      </Link>
      {post && !hidden(s, me.id, post.authorId) ? (
        <PostCard key={post.id} post={post} startOpen {...session} />
      ) : (
        <Empty>This post is no longer available.</Empty>
      )}
    </div>
  );
}

export const PostScreen = () => <SignedIn>{(session) => <SinglePost {...session} />}</SignedIn>;

export const FeedScreen = () => (
  <SignedIn
    loading={
      <div className="mx-auto max-w-2xl">
        <PostSkeletons count={3} />
      </div>
    }
  >
    {(session) => <Feed {...session} />}
  </SignedIn>
);
