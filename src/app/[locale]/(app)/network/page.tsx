import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConnectionActions } from "@/features/connection/components/connection-actions";
import { findPeople, getNetwork } from "@/features/connection/queries";
import type { Relationship } from "@/features/connection/rules";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Connections"))("title") };
}

interface Person {
  id: string;
  name: string;
  username: string;
  headline: string | null;
  avatarKey: string | null;
  image: string | null;
}

function Row({ person, note, children }: { person: Person; note?: string; children: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={person.name} avatarKey={person.avatarKey} image={person.image} size={48} />
        <div className="min-w-0">
          <Link href={`/in/${person.username}`} className="font-medium break-words hover:underline">
            {person.name}
          </Link>
          {person.headline && (
            <p className="text-sm break-words text-muted-foreground">{person.headline}</p>
          )}
          {note && <p className="text-xs text-muted-foreground">{note}</p>}
        </div>
      </div>
      {children}
    </li>
  );
}

type Props = { searchParams: Promise<{ q?: string | string[] }> };

export default async function NetworkPage({ searchParams }: Props) {
  const user = await requireUser("/network");
  const { q: raw } = await searchParams;
  const q = typeof raw === "string" ? raw.trim().slice(0, 100) : "";
  const [t, network, people] = await Promise.all([
    getTranslations("Connections"),
    getNetwork(user.id),
    findPeople(user.id, q),
  ]);

  const actions = (person: Person, relationship: Relationship, connectionId?: string) => (
    <ConnectionActions userId={person.id} relationship={relationship} connectionId={connectionId} />
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>

      <Section title={q ? t("results") : t("suggestions")}>
        <form method="get" className="flex gap-2">
          <Input
            name="q"
            type="search"
            defaultValue={q}
            maxLength={100}
            aria-label={t("findPeople")}
            placeholder={t("findPeople")}
          />
          <Button type="submit">{t("searchButton")}</Button>
        </form>
        {people.length === 0 ? (
          <p className="text-sm text-muted-foreground">{q ? t("noPeople") : t("noSuggestions")}</p>
        ) : (
          <ul className="space-y-4">
            {people.map((p) => (
              <Row
                key={p.user.id}
                person={p.user}
                note={p.mutual > 0 ? t("mutual", { count: p.mutual }) : undefined}
              >
                {actions(p.user, p.relationship, p.connectionId)}
              </Row>
            ))}
          </ul>
        )}
      </Section>

      {network.incoming.length > 0 && (
        <Section title={t("incoming", { count: network.incoming.length })}>
          <ul className="space-y-4">
            {network.incoming.map((c) => (
              <Row key={c.id} person={c.user}>
                {actions(c.user, "incoming", c.id)}
              </Row>
            ))}
          </ul>
        </Section>
      )}

      <Section title={t("connections", { count: network.connections.length })}>
        {network.connections.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("empty")}</p>
        ) : (
          <ul className="space-y-4">
            {network.connections.map((c) => (
              <Row
                key={c.id}
                person={c.user}
                note={c.mutual > 0 ? t("mutual", { count: c.mutual }) : undefined}
              >
                {actions(c.user, "connected")}
              </Row>
            ))}
          </ul>
        )}
      </Section>

      {network.outgoing.length > 0 && (
        <Section title={t("sent", { count: network.outgoing.length })}>
          <ul className="space-y-4">
            {network.outgoing.map((c) => (
              <Row key={c.id} person={c.user}>
                {actions(c.user, "outgoing")}
              </Row>
            ))}
          </ul>
        </Section>
      )}

      {network.blocked.length > 0 && (
        <Section title={t("blockedTitle")}>
          <ul className="space-y-4">
            {network.blocked.map((b) => (
              <Row key={b.id} person={b.user}>
                {actions(b.user, "blocked")}
              </Row>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
