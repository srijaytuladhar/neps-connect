// Sample analytics. One browser has no real audience, so views and reach are made up.
import { seeded } from "./art";
import type { Post, State } from "./types";

const HOUR = 3_600_000;

/** Who looked at Samir's profile, and how many hours ago. */
const VIEWS: [string, number][] = [
  ["aasha", 2],
  ["prakash", 9],
  ["sunita", 27],
  ["rohan", 50],
  ["nisha", 75],
  ["bibek", 120],
];

const POSTS: [number, string][] = [
  [72, "Good interviews are conversations. Tell candidates what happens next, and then do it."],
  [170, "Three things I look for in a CV: clear roles, real results and a way to reach you."],
  [340, "Thank you to everyone who came to our hiring drive in Kathmandu."],
];

/** Adds the sample viewers and a few older posts to look at. Does nothing the second time. */
export function addAnalytics(s: State, now = Date.now()) {
  if (s.profileViews) return;
  const at = (hours: number) => new Date(now - hours * HOUR).toISOString();
  s.profileViews = VIEWS.map(([viewerId, hours]) => ({ userId: "samir", viewerId, at: at(hours) }));
  POSTS.forEach(([hours, text], i) => {
    const id = `a-${i}`;
    s.posts.push({
      id,
      authorId: "samir",
      text,
      image: null,
      repostOf: null,
      createdAt: at(hours),
    });
    for (const userId of ["aasha", "bibek", "nisha"].slice(i))
      s.reactions.push({ postId: id, userId, kind: "LIKE" });
  });
}

export function postStats(s: State, post: Post, now = Date.now()) {
  const reactions = s.reactions.filter((r) => r.postId === post.id);
  const comments = s.comments.filter((c) => c.postId === post.id);
  const reposts = s.posts.filter((p) => p.repostOf === post.id);
  const engaged = new Set(
    [
      ...reactions.map((r) => r.userId),
      ...comments.map((c) => c.authorId),
      ...reposts.map((p) => p.authorId),
    ].filter((id) => id !== post.authorId),
  ).size;

  // The made-up audience grows over a post's first day, then stays put.
  const random = seeded(`reach-${post.id}`);
  const age = Math.min(1, (now - new Date(post.createdAt).getTime()) / (24 * HOUR));
  const reach = engaged + Math.round(random(60, 420) * Math.max(0, age));
  const impressions = Math.round((reach * random(120, 180)) / 100);

  return {
    impressions,
    reach,
    reactions: reactions.length,
    comments: comments.length,
    reposts: reposts.length,
  };
}
