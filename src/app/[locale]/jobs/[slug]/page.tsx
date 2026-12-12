import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ClientMessages } from "@/components/messages-provider";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { getMembershipRole } from "@/features/company/queries";
import { ApplyForm } from "@/features/job/components/apply-form";
import { SaveJobButton } from "@/features/job/components/job-actions";
import { getJobBySlug, getViewerJobState } from "@/features/job/queries";
import { acceptsApplications } from "@/features/job/rules";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { formatDay } from "@/lib/format/date";
import { formatSalary } from "@/lib/format/npr";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const job = await getJobBySlug((await params).slug);
  if (!job) return {};
  const title = `${job.title} · ${job.company.name}`;
  const description = job.description.slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/jobs/${job.slug}` },
    openGraph: { title, description, url: `/jobs/${job.slug}` },
  };
}

export default async function JobPage({ params }: Props) {
  const job = await getJobBySlug((await params).slug);
  if (!job) notFound();

  const [viewer, t, locale] = await Promise.all([
    getCurrentUser(),
    getTranslations("Jobs"),
    getLocale(),
  ]);
  const [role, state] = viewer
    ? await Promise.all([
        getMembershipRole(job.companyId, viewer.id),
        getViewerJobState(viewer.id, job.id),
      ])
    : [null, null];
  const open = acceptsApplications(job);
  const salary = formatSalary(job.salaryMin, job.salaryMax, locale);

  let apply;
  if (state?.applicationStatus) {
    apply = (
      <p className="text-sm">
        {t("applied", { status: t(`statuses.${state.applicationStatus}`) })}
      </p>
    );
  } else if (!open) {
    apply = <p className="text-sm">{t("closedNote")}</p>;
  } else if (!viewer || !state) {
    apply = (
      <Button asChild>
        <Link href={`/login?next=${encodeURIComponent(`/jobs/${job.slug}`)}`}>
          {t("logInToApply")}
        </Link>
      </Button>
    );
  } else if (role) {
    apply = <p className="text-sm">{t("ownJob")}</p>;
  } else if (!viewer.emailVerified) {
    apply = <p className="text-sm">{t("verifyFirst")}</p>;
  } else if (!state.cvName) {
    apply = (
      <p className="text-sm">
        {t("needCv")}{" "}
        <Link href="/profile/edit" className="underline">
          {t("addCv")}
        </Link>
      </p>
    );
  } else {
    apply = <ApplyForm jobId={job.id} cvName={state.cvName} />;
  }

  return (
    <ClientMessages namespaces={["Errors", "Jobs"]}>
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="space-y-2 rounded-xl border bg-card p-4 sm:p-6">
          <h1 className="text-2xl font-semibold break-words">{job.title}</h1>
          <Link href={`/company/${job.company.slug}`} className="block break-words underline">
            {job.company.name}
          </Link>
          <p className="text-sm text-muted-foreground">
            {[
              job.municipality,
              job.district?.nameEn,
              t(`modes.${job.workMode}`),
              t(`types.${job.employmentType}`),
              t(`levels.${job.experienceLevel}`),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {salary && <p className="text-sm">{t("perMonth", { salary })}</p>}
          <p className="text-sm text-muted-foreground">
            {open ? t("applyBy", { date: formatDay(job.deadline, locale) }) : t("closed")}
          </p>
          {state && <SaveJobButton jobId={job.id} saved={state.saved} />}
        </header>

        <Section title={t("description")}>
          <p className="text-sm break-words whitespace-pre-line">{job.description}</p>
          {job.skills.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {job.skills.map(({ skill }) => (
                <li key={skill.name} className="rounded-full border px-3 py-1 text-sm">
                  {skill.name}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={t("applyTitle")}>{apply}</Section>
      </div>
    </ClientMessages>
  );
}
