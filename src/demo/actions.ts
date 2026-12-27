// Everything a person can do. Each function changes the state in place; store.tsx saves it.
import { nextStatuses, type ApplicationStatus } from "@/features/application/rules";
import { canSendRequest, relationshipOf } from "@/features/connection/rules";
import { acceptsApplications } from "@/features/job/rules";
import { slugify } from "@/lib/slug";
import { addAnalytics } from "./analytics-data";
import { coverFor } from "./art";
import { addRandomFeed, randomText } from "./random-feed";
import { canMessage, connectionIds, relationship } from "./select";
import { createSeed } from "./seed";
import {
  STATUS_LABELS,
  type Company,
  type CvFile,
  type Job,
  type ReactionKind,
  type State,
  type User,
} from "./types";

export const newId = () => Math.random().toString(36).slice(2, 10);
const now = () => new Date().toISOString();

function me(s: State) {
  const user = s.users.find((u) => u.id === s.sessionUserId);
  if (!user) throw new Error("Not logged in");
  return user;
}

export function notify(s: State, userId: string, actorId: string, text: string, href: string) {
  if (userId === actorId) return;
  s.notifications.push({ id: newId(), userId, actorId, text, href, createdAt: now(), read: false });
}

export const login = (userId: string) => (s: State) => {
  if (s.users.some((u) => u.id === userId && u.canLogin)) s.sessionUserId = userId;
};
export const logout = () => (s: State) => {
  s.sessionUserId = null;
};
export const resetDemo = () => (s: State) => {
  Object.assign(s, createSeed(), {
    sessionUserId: s.sessionUserId,
    feedSeeded: false,
    profileViews: undefined,
  });
  addRandomFeed(s);
  addAnalytics(s);
};

// ------------------------------------------------------------ profile

export const updateMe = (patch: Partial<Omit<User, "id" | "username">>) => (s: State) => {
  Object.assign(me(s), patch);
};

// ------------------------------------------------------------ connections

export const sendRequest = (otherId: string) => (s: State) => {
  const user = me(s);
  if (!canSendRequest(relationshipOf(relationship(s, user.id, otherId)))) return;
  const id = newId();
  s.connections.push({ id, requesterId: user.id, addresseeId: otherId, status: "PENDING" });
  // Dummy users accept after a few seconds.
  s.pending.push({ id: newId(), dueAt: Date.now() + 6000, kind: "accept", connectionId: id });
};

const between = (s: State, a: string, b: string) => (c: State["connections"][number]) =>
  (c.requesterId === a && c.addresseeId === b) || (c.requesterId === b && c.addresseeId === a);

/** Rejects, withdraws or removes. */
export const removeConnection = (otherId: string) => (s: State) => {
  const match = between(s, me(s).id, otherId);
  s.connections = s.connections.filter((c) => !match(c));
};

export const acceptRequest = (otherId: string) => (s: State) => {
  const user = me(s);
  const request = s.connections.find(
    (c) => c.requesterId === otherId && c.addresseeId === user.id && c.status === "PENDING",
  );
  if (!request) return;
  request.status = "ACCEPTED";
  notify(s, otherId, user.id, "accepted your connection request", `/in/${user.username}`);
};

export const block = (otherId: string) => (s: State) => {
  removeConnection(otherId)(s);
  s.blocks.push({ blockerId: me(s).id, blockedId: otherId });
};
export const unblock = (otherId: string) => (s: State) => {
  const id = me(s).id;
  s.blocks = s.blocks.filter((b) => !(b.blockerId === id && b.blockedId === otherId));
};

export const toggleFollow = (companyId: string) => (s: State) => {
  const userId = me(s).id;
  const at = s.follows.findIndex((f) => f.userId === userId && f.companyId === companyId);
  if (at >= 0) s.follows.splice(at, 1);
  else s.follows.push({ userId, companyId });
};

// ------------------------------------------------------------ feed

export const createPost = (text: string, image: string | null) => (s: State) => {
  if (!text.trim() && !image) return;
  s.posts.push({
    id: newId(),
    authorId: me(s).id,
    text: text.trim(),
    image,
    repostOf: null,
    createdAt: now(),
  });
};

/** How many posts that arrived live are kept, so the demo data cannot grow without end. */
const LIVE_LIMIT = 50;

/** A random connection publishes something, and you are told about it. */
export const publishRandomPost = () => (s: State) => {
  const user = me(s);
  const authors = [...connectionIds(s, user.id)];
  if (authors.length === 0) return;
  const pick = <T>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)]!;
  const authorId = pick(authors);
  const id = `live-${newId()}`;
  s.posts.push({
    id,
    authorId,
    text: randomText(pick),
    image: Math.random() < 0.3 ? coverFor(id) : null,
    repostOf: null,
    createdAt: now(),
  });
  notify(s, user.id, authorId, "published a new post", `/posts/${id}`);

  const old = s.posts.filter((p) => p.id.startsWith("live-")).slice(0, -LIVE_LIMIT);
  for (const post of old) {
    s.posts = s.posts.filter((p) => p.id !== post.id && p.repostOf !== post.id);
    s.reactions = s.reactions.filter((r) => r.postId !== post.id);
    s.comments = s.comments.filter((c) => c.postId !== post.id);
    s.notifications = s.notifications.filter((n) => n.href !== `/posts/${post.id}`);
  }
};

export const repost = (postId: string) => (s: State) => {
  const user = me(s);
  const target = s.posts.find((p) => p.id === postId);
  if (!target) return;
  const originalId = target.repostOf ?? target.id;
  if (s.posts.some((p) => p.repostOf === originalId && p.authorId === user.id)) return;
  s.posts.push({
    id: newId(),
    authorId: user.id,
    text: "",
    image: null,
    repostOf: originalId,
    createdAt: now(),
  });
  notify(s, target.authorId, user.id, "reposted your post", `/posts/${originalId}`);
};

export const deletePost = (postId: string) => (s: State) => {
  const userId = me(s).id;
  if (!s.posts.some((p) => p.id === postId && p.authorId === userId)) return;
  const gone = new Set(
    s.posts.filter((p) => p.id === postId || p.repostOf === postId).map((p) => p.id),
  );
  s.posts = s.posts.filter((p) => !gone.has(p.id));
  s.reactions = s.reactions.filter((r) => !gone.has(r.postId));
  s.comments = s.comments.filter((c) => !gone.has(c.postId));
};

/** Choosing the current reaction again removes it. */
export const react = (postId: string, kind: ReactionKind) => (s: State) => {
  const user = me(s);
  const post = s.posts.find((p) => p.id === postId);
  if (!post) return;
  const at = s.reactions.findIndex((r) => r.postId === postId && r.userId === user.id);
  const previous = s.reactions[at];
  if (previous) s.reactions.splice(at, 1);
  if (previous?.kind === kind) return;
  s.reactions.push({ postId, userId: user.id, kind });
  if (!previous) notify(s, post.authorId, user.id, "reacted to your post", `/posts/${postId}`);
};

export const addComment = (postId: string, text: string) => (s: State) => {
  const user = me(s);
  const post = s.posts.find((p) => p.id === postId);
  if (!post || !text.trim()) return;
  s.comments.push({
    id: newId(),
    postId,
    authorId: user.id,
    text: text.trim(),
    createdAt: now(),
  });
  notify(s, post.authorId, user.id, "commented on your post", `/posts/${postId}`);
};

export const deleteComment = (commentId: string) => (s: State) => {
  const userId = me(s).id;
  s.comments = s.comments.filter((c) => !(c.id === commentId && c.authorId === userId));
};

// ------------------------------------------------------------ messages

/** `id` is chosen by the caller, so it can open the conversation straight away. */
export const startConversation = (otherId: string, id: string) => (s: State) => {
  const userId = me(s).id;
  if (!canMessage(s, userId, otherId)) return;
  if (s.conversations.some((c) => c.memberIds.includes(userId) && c.memberIds.includes(otherId)))
    return;
  s.conversations.push({ id, memberIds: [userId, otherId] });
};

export const sendMessage = (conversationId: string, text: string) => (s: State) => {
  const userId = me(s).id;
  const conversation = s.conversations.find((c) => c.id === conversationId);
  const otherId = conversation?.memberIds.find((id) => id !== userId);
  if (!otherId || !text.trim() || !canMessage(s, userId, otherId)) return;
  s.messages.push({
    id: newId(),
    conversationId,
    senderId: userId,
    text: text.trim(),
    createdAt: now(),
    read: false,
  });
  if (!s.pending.some((p) => p.kind === "reply" && p.conversationId === conversationId)) {
    s.pending.push({
      id: newId(),
      dueAt: Date.now() + 3000,
      kind: "reply",
      conversationId,
      senderId: otherId,
    });
  }
};

export const markConversationRead = (conversationId: string) => (s: State) => {
  const userId = me(s).id;
  for (const m of s.messages)
    if (m.conversationId === conversationId && m.senderId !== userId) m.read = true;
};

export const markNotificationsRead = (id?: string) => (s: State) => {
  const userId = me(s).id;
  for (const n of s.notifications) if (n.userId === userId && (!id || n.id === id)) n.read = true;
};

// ------------------------------------------------------------ companies and jobs

export const saveCompany =
  (id: string, fields: Omit<Company, "id" | "slug" | "adminIds">) => (s: State) => {
    const userId = me(s).id;
    const existing = s.companies.find((c) => c.id === id);
    if (existing) {
      if (existing.adminIds.includes(userId)) Object.assign(existing, fields);
      return;
    }
    const base = slugify(fields.name, 60) || "company";
    const taken = base === "new" || s.companies.some((c) => c.slug === base);
    const slug = taken ? `${base}-${id}` : base;
    s.companies.push({ ...fields, id, slug, adminIds: [userId] });
  };

const manages = (s: State, companyId: string) =>
  s.companies.some((c) => c.id === companyId && c.adminIds.includes(me(s).id));

export const saveJob = (job: Job) => (s: State) => {
  if (!manages(s, job.companyId)) return;
  const at = s.jobs.findIndex((j) => j.id === job.id);
  if (at >= 0) s.jobs[at] = job;
  else s.jobs.push(job);
};

export const setJobStatus = (jobId: string, status: Job["status"]) => (s: State) => {
  const job = s.jobs.find((j) => j.id === jobId);
  if (job && manages(s, job.companyId)) job.status = status;
};

export const toggleSaved = (jobId: string) => (s: State) => {
  const userId = me(s).id;
  const at = s.savedJobs.findIndex((x) => x.userId === userId && x.jobId === jobId);
  if (at >= 0) s.savedJobs.splice(at, 1);
  else s.savedJobs.push({ userId, jobId });
};

export const apply = (jobId: string, coverLetter: string, cv: CvFile) => (s: State) => {
  const user = me(s);
  const job = s.jobs.find((j) => j.id === jobId);
  if (!job || manages(s, job.companyId)) return;
  if (!acceptsApplications({ status: job.status, deadline: new Date(job.deadline) })) return;
  if (s.applications.some((a) => a.jobId === jobId && a.userId === user.id)) return;
  s.applications.push({
    id: newId(),
    jobId,
    userId: user.id,
    coverLetter: coverLetter.trim(),
    cv,
    status: "APPLIED",
    createdAt: now(),
  });
  for (const adminId of s.companies.find((c) => c.id === job.companyId)?.adminIds ?? [])
    notify(s, adminId, user.id, `applied for ${job.title}`, `/jobs/${jobId}`);
};

export const moveApplication = (applicationId: string, to: ApplicationStatus) => (s: State) => {
  const application = s.applications.find((a) => a.id === applicationId);
  const job = s.jobs.find((j) => j.id === application?.jobId);
  if (!application || !job || !manages(s, job.companyId)) return;
  if (!nextStatuses(application.status).includes(to)) return;
  application.status = to;
  notify(
    s,
    application.userId,
    me(s).id,
    `moved your application for ${job.title} to "${STATUS_LABELS[to]}"`,
    "/applications",
  );
};
