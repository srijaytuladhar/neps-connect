import { Briefcase, MessageSquare, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { HomeActions } from "@/components/layout/home-actions";

const features = [
  { icon: UserRound, title: "profilesTitle", body: "profilesBody" },
  { icon: Briefcase, title: "jobsTitle", body: "jobsBody" },
  { icon: MessageSquare, title: "messagingTitle", body: "messagingBody" },
] as const;

export default function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale(use(params).locale);
  const t = useTranslations("Home");

  return (
    <div className="space-y-12">
      <section className="mx-auto max-w-2xl space-y-4 py-6 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          {t("heading")}
        </h1>
        <p className="text-pretty text-muted-foreground">{t("intro")}</p>
        <HomeActions />
      </section>

      <section aria-labelledby="features" className="space-y-4">
        <h2 id="features" className="text-xl font-medium">
          {t("featuresHeading")}
        </h2>
        <ul className="grid gap-4 sm:grid-cols-3">
          {features.map(({ icon: Icon, title, body }) => (
            <li key={title} className="space-y-2 rounded-xl border bg-card p-5">
              <Icon aria-hidden className="size-5" />
              <h3 className="font-medium">{t(title)}</h3>
              <p className="text-sm text-muted-foreground">{t(body)}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
