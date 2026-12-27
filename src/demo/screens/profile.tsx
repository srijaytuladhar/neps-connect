"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { currentMonth, formatMonthYear, fromMonthValue } from "@/lib/format/date";
import { coverFor, ownCover } from "../art";
import { connectionIds, mutualCount, standing } from "../select";
import type { Session } from "../store";
import { card, Empty, muted, SignedIn, UserAvatar } from "../ui";
import { ProfileViewers, viewersOf } from "./analytics";
import { ConnectionButtons } from "./network";

export const monthLabel = (month: string | null) =>
  month ? formatMonthYear(fromMonthValue(month), "en") : "Present";

function Profile(session: Session) {
  const { s, me } = session;
  const { username } = useParams<{ username: string }>();
  const user = s.users.find((u) => u.username === username);
  if (!user || standing(s, me.id, user.id) === "blockedBy")
    return <Empty>This profile is not available.</Empty>;

  const company = s.companies.find((c) => c.adminIds.includes(user.id));
  const count = connectionIds(s, user.id).size;
  const mutual = user.id === me.id ? 0 : mutualCount(s, me.id, user.id);
  const place = [user.municipality, user.district].filter(Boolean).join(", ");
  const experiences = [...user.experiences].sort((a, b) =>
    (b.end ?? currentMonth()).localeCompare(a.end ?? currentMonth()),
  );

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <section className="overflow-hidden rounded-xl border bg-card">
        {/* eslint-disable-next-line @next/next/no-img-element -- a data URL from this browser */}
        <img
          src={ownCover(user.cover) ?? coverFor(user.id, company?.id)}
          alt=""
          className="h-32 w-full object-cover sm:h-44"
        />
        <div className="space-y-3 px-4 pb-4 sm:px-5 sm:pb-5">
          <div className="relative -mt-14 w-fit rounded-full border-4 border-card bg-card">
            <UserAvatar user={user} size={104} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold">{user.name}</h1>
            <p>{user.headline}</p>
            <p className={muted}>
              {[place, `${count} connections`, mutual ? `${mutual} mutual` : ""]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {user.id === me.id ? (
              <Button asChild size="sm">
                <Link href="/profile/edit">Edit profile</Link>
              </Button>
            ) : (
              <ConnectionButtons {...session} user={user} />
            )}
          </div>
        </div>
      </section>

      {user.id === me.id && (
        <section className={`${card} space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-medium">
              Who viewed your profile ({viewersOf(s, me.id).length})
            </h2>
            <Link href="/analytics" className="text-sm underline">
              See analytics
            </Link>
          </div>
          <ProfileViewers s={s} me={me} />
        </section>
      )}

      {user.about && (
        <section className={`${card} space-y-2`}>
          <h2 className="text-lg font-medium">About</h2>
          <p className="whitespace-pre-wrap">{user.about}</p>
        </section>
      )}
      {experiences.length > 0 && (
        <section className={`${card} space-y-3`}>
          <h2 className="text-lg font-medium">Experience</h2>
          {experiences.map((x) => (
            <div key={x.id}>
              <p className="font-medium">{x.title}</p>
              <p className="text-sm">{x.company}</p>
              <p className={muted}>
                {monthLabel(x.start)} – {monthLabel(x.end)}
              </p>
              {x.description && <p className="text-sm whitespace-pre-wrap">{x.description}</p>}
            </div>
          ))}
        </section>
      )}
      {user.educations.length > 0 && (
        <section className={`${card} space-y-3`}>
          <h2 className="text-lg font-medium">Education</h2>
          {user.educations.map((e) => (
            <div key={e.id}>
              <p className="font-medium">{e.school}</p>
              <p className="text-sm">{[e.degree, e.field].filter(Boolean).join(", ")}</p>
              <p className={muted}>{[e.startYear, e.endYear].filter(Boolean).join(" – ")}</p>
            </div>
          ))}
        </section>
      )}
      {user.skills.length > 0 && (
        <section className={`${card} space-y-3`}>
          <h2 className="text-lg font-medium">Skills</h2>
          <ul className="flex flex-wrap gap-2">
            {user.skills.map((skill) => (
              <li key={skill} className="rounded-full bg-muted px-3 py-1 text-sm">
                {skill}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export const ProfileScreen = () => <SignedIn>{(session) => <Profile {...session} />}</SignedIn>;
