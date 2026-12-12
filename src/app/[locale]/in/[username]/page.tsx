import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Avatar } from "@/components/avatar";
import { ClientMessages } from "@/components/messages-provider";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { ConnectionActions } from "@/features/connection/components/connection-actions";
import {
  countConnections,
  getIncomingRequestId,
  getMutualCounts,
  getRelationship,
} from "@/features/connection/queries";
import { isHidden } from "@/features/connection/rules";
import { getPublicProfile, type PublicProfile } from "@/features/profile/queries";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { formatMonthYear } from "@/lib/format/date";
import { publicUrl } from "@/lib/storage/public-url";

type Props = { params: Promise<{ username: string }> };

const location = (profile: PublicProfile) =>
  [profile.municipality, profile.district?.nameEn, profile.district?.province.nameEn]
    .filter(Boolean)
    .join(", ");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await getPublicProfile((await params).username);
  if (!profile) return {};
  const description = profile.headline ?? profile.about?.slice(0, 160) ?? undefined;

  return {
    title: profile.name,
    description,
    alternates: { canonical: `/in/${profile.username}` },
    openGraph: {
      type: "profile",
      title: profile.name,
      description,
      url: `/in/${profile.username}`,
      username: profile.username,
    },
  };
}

export default async function ProfilePage({ params }: Props) {
  const profile = await getPublicProfile((await params).username);
  if (!profile) notFound();

  const [viewer, t, locale] = await Promise.all([
    getCurrentUser(),
    getTranslations("Profile"),
    getLocale(),
  ]);
  const cover = publicUrl(profile.coverKey);

  // Signed in, a blocked pair cannot see each other. Signed out, the page stays public.
  const relationship = viewer ? await getRelationship(viewer.id, profile.id) : "none";
  if (isHidden(relationship)) notFound();
  const [connectionCount, mutual, requestId] = await Promise.all([
    countConnections(profile.id),
    viewer && relationship !== "self"
      ? getMutualCounts(viewer.id, [profile.id]).then((m) => m.get(profile.id) ?? 0)
      : 0,
    viewer && relationship === "incoming" ? getIncomingRequestId(viewer.id, profile.id) : undefined,
  ]);
  const tc = await getTranslations("Connections");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="overflow-hidden rounded-xl border bg-card">
        {cover ? (
          <Image
            src={cover}
            alt=""
            width={1600}
            height={400}
            sizes="(max-width: 768px) 100vw, 768px"
            priority
            className="h-32 w-full object-cover sm:h-48"
          />
        ) : (
          <div className="h-24 bg-muted" />
        )}
        <div className="space-y-2 p-4 sm:p-6">
          <Avatar
            name={profile.name}
            avatarKey={profile.avatarKey}
            image={profile.image}
            size={96}
            className="-mt-16 border-4 border-card"
          />
          <h1 className="text-2xl font-semibold break-words">{profile.name}</h1>
          {profile.headline && <p className="break-words">{profile.headline}</p>}
          <p className="text-sm text-muted-foreground">{location(profile)}</p>
          <p className="text-sm text-muted-foreground">
            {tc("connectionCount", { count: connectionCount })}
            {mutual > 0 && ` · ${tc("mutualOnProfile", { count: mutual })}`}
          </p>
          {viewer && relationship !== "self" && (
            <ClientMessages namespaces={["Errors", "Connections"]}>
              <ConnectionActions
                userId={profile.id}
                relationship={relationship}
                connectionId={requestId}
              />
            </ClientMessages>
          )}
          {viewer?.id === profile.id && (
            <Button asChild variant="outline">
              <Link href="/profile/edit">{t("editTitle")}</Link>
            </Button>
          )}
        </div>
      </header>

      {profile.about && (
        <Section title={t("about")}>
          <p className="text-sm break-words whitespace-pre-line">{profile.about}</p>
        </Section>
      )}

      {profile.experiences.length > 0 && (
        <Section title={t("experience")}>
          <ul className="space-y-4">
            {profile.experiences.map((item) => (
              <li key={item.id} className="text-sm break-words">
                <p className="font-medium">{item.title}</p>
                <p>
                  {item.companyName}
                  {item.employmentType && ` · ${t(`types.${item.employmentType}`)}`}
                </p>
                <p className="text-muted-foreground">
                  {formatMonthYear(item.startDate, locale)} –{" "}
                  {item.endDate ? formatMonthYear(item.endDate, locale) : t("present")}
                </p>
                {item.description && <p className="mt-1 whitespace-pre-line">{item.description}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {profile.educations.length > 0 && (
        <Section title={t("education")}>
          <ul className="space-y-4">
            {profile.educations.map((item) => (
              <li key={item.id} className="text-sm break-words">
                <p className="font-medium">{item.school}</p>
                <p>{[item.degree, item.field].filter(Boolean).join(", ")}</p>
                <p className="text-muted-foreground">
                  {[item.startYear, item.endYear].filter(Boolean).join(" – ")}
                </p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {profile.skills.length > 0 && (
        <Section title={t("skills")}>
          <ul className="flex flex-wrap gap-2">
            {profile.skills.map(({ skill }) => (
              <li key={skill.name} className="rounded-full border px-3 py-1 text-sm">
                {skill.name}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
