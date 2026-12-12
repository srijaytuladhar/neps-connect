import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { getMyApplications } from "@/features/application/queries";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/lib/auth/session";
import { formatDay } from "@/lib/format/date";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Jobs"))("applicationsTitle") };
}

export default async function ApplicationsPage() {
  const user = await requireUser("/applications");
  const [t, locale, applications] = await Promise.all([
    getTranslations("Jobs"),
    getLocale(),
    getMyApplications(user.id),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">{t("applicationsTitle")}</h1>
      {applications.length === 0 && (
        <p className="text-sm text-muted-foreground">{t("noApplications")}</p>
      )}
      <ul className="space-y-3">
        {applications.map((item) => (
          <li key={item.id} className="space-y-1 rounded-xl border bg-card p-4 text-sm">
            <Link href={`/jobs/${item.job.slug}`} className="font-medium break-words underline">
              {item.job.title}
            </Link>
            <p className="break-words">{item.job.company.name}</p>
            <p className="font-medium">{t(`statuses.${item.status}`)}</p>
            <p className="text-xs text-muted-foreground">
              {t("appliedOn", { date: formatDay(item.createdAt, locale) })}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
