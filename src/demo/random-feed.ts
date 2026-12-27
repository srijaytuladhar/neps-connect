// A long, made-up feed. The same "now" always gives the same posts.
import { coverFor, seeded } from "./art";
import type { State } from "./types";

const HOUR = 3_600_000;

/** Most posts come from Samir's connections, so more than 100 show in the feed from the start. */
const CONNECTED = ["aasha", "bibek", "nisha"];
const OTHERS = ["prakash", "sunita", "rohan"];

const TOPICS = [
  "interview preparation",
  "remote work",
  "writing a clear CV",
  "giving useful feedback",
  "onboarding new joiners",
  "learning TypeScript",
  "user research",
  "salary conversations",
  "mentoring interns",
  "time management",
  "data dashboards",
  "public speaking",
];
const PLACES = ["Kathmandu", "Pokhara", "Lalitpur", "Bhaktapur", "Biratnagar", "Butwal", "Dharan"];

const TEMPLATES: ((topic: string, place: string) => string)[] = [
  (t) => `Spent the morning on ${t}. Small steps, but it adds up.`,
  (t) => `What is one thing you wish you had known earlier about ${t}?`,
  (t, p) => `Great meetup in ${p} today. We talked a lot about ${t}.`,
  (t) => `A short note on ${t}: start simple, then improve.`,
  (t, p) => `Anyone in ${p} interested in a study circle on ${t}?`,
  (t) => `I changed my mind about ${t} this month. Happy to explain over tea.`,
  (t) => `Three hours, two cups of chiya and one good lesson about ${t}.`,
  (t, p) => `Working from ${p} this week. The view helps with ${t}.`,
  (t) => `Thank you to everyone who shared advice on ${t}. It really helped.`,
  (t) => `Reading recommendations on ${t}, please!`,
  (t, p) => `Our ${p} workshop on ${t} is done. Full room and great questions.`,
  (t) => `Hot take: ${t} matters more than most job descriptions admit.`,
];

const COMMENTS = [
  "Well said.",
  "I agree with this.",
  "Thanks for sharing!",
  "Count me in.",
  "This helped me today.",
  "Would love to hear more.",
];

/** One made-up post text. */
export function randomText(pick: <T>(items: readonly T[]) => T) {
  return pick(TEMPLATES)(pick(TOPICS), pick(PLACES));
}

export function addRandomFeed(s: State, now = Date.now()) {
  if (s.feedSeeded) return;
  s.feedSeeded = true;

  const random = seeded("feed");
  const pick = <T>(items: readonly T[]) => items[random(0, items.length - 1)]!;
  const kinds = ["LIKE", "CELEBRATE", "SUPPORT", "INSIGHTFUL"] as const;
  const people = [...CONNECTED, ...OTHERS];
  let hoursAgo = 4;

  for (let i = 0; i < 132; i++) {
    const id = `r-${i}`;
    hoursAgo += random(1, 7);
    s.posts.push({
      id,
      // Every sixth post is from someone Samir has not connected with yet.
      authorId: i % 6 === 5 ? pick(OTHERS) : pick(CONNECTED),
      text: randomText(pick),
      image: random(0, 3) === 0 ? coverFor(`post-${i}`) : null,
      repostOf: null,
      createdAt: new Date(now - hoursAgo * HOUR).toISOString(),
    });
    for (const userId of people)
      if (random(0, 3) === 0) s.reactions.push({ postId: id, userId, kind: pick(kinds) });
    if (random(0, 4) === 0)
      s.comments.push({
        id: `rc-${i}`,
        postId: id,
        authorId: pick(people),
        text: pick(COMMENTS),
        createdAt: new Date(now - (hoursAgo - 1) * HOUR).toISOString(),
      });
  }
}
