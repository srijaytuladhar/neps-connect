import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { requireCompanyAdmin } from "@/features/job/access";
import { CloseJobButton } from "@/features/job/components/job-actions";
import { ReopenForm } from "@/features/job/components/job-form";
import { getManagedJobs } from "@/features/job/queries";
import { acceptsApplications } from "@/features/job/rules";
import { Link } from "@/i18n/navigation";
import { formatDay } from "@/lib/format/date";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Jobs"))("manageTitle"), robots: { index: false } };
}

export default async function CompanyJobsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { company } = await requireCompanyAdmin(slug, `/company/${slug}/jobs`);
  const [t, locale, jobs] = await Promise.all([
    getTranslations("Jobs"),
    getLocale(),
    getManagedJobs(company.id),
  ]);
  const base = `/company/${company.slug}/jobs`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold break-words">
          {t("manageTitle")} · {company.name}
        </h1>
        <Button asChild>
          <Link href={`${base}/new`}>{t("post")}</Link>
        </Button>
      </div>
      {jobs.length === 0 && <p className="text-sm text-muted-foreground">{t("noJobs")}</p>}
      <ul className="space-y-3">
        {jobs.map((job) => {
          const open = acceptsApplications(job);
          return (
            <li key={job.id} className="space-y-3 rounded-xl border bg-card p-4 text-sm">
              <Link href={`/jobs/${job.slug}`} className="font-medium break-words underline">
                {job.title}
              </Link>
              <p className="text-muted-foreground">
                {open ? t("applyBy", { date: formatDay(job.deadline, locale) }) : t("closed")}
              </p>
              <div className="flex flex-wrap items-start gap-2">
                <Button asChild variant="outline">
                  <Link href={`${base}/${job.id}/applicants`}>
                    {t("applicants", { count: job._count.applications })}
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href={`${base}/${job.id}/edit`}>{t("edit")}</Link>
                </Button>
                {open && <CloseJobButton jobId={job.id} />}
              </div>
              {!open && <ReopenForm jobId={job.id} />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
