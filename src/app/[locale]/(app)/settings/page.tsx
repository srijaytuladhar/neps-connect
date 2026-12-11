import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Section } from "@/components/section";
import { DeleteAccountForm, UsernameForm } from "@/features/profile/components/account-forms";
import { requireUser } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Account"))("settings") };
}

export default async function SettingsPage() {
  const user = await requireUser("/settings");
  const [t, profile] = await Promise.all([getTranslations("Account"), getTranslations("Profile")]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">{t("settings")}</h1>
      <p className="text-sm break-all text-muted-foreground">{user.email}</p>
      <Section title={profile("profileAddress")}>
        <UsernameForm username={user.username} />
      </Section>
      <Section title={profile("deleteAccount")}>
        <DeleteAccountForm username={user.username} />
      </Section>
    </div>
  );
}
