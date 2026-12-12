import { getLocale, getTranslations } from "next-intl/server";
import { Avatar } from "@/components/avatar";
import { Link } from "@/i18n/navigation";
import { formatDay } from "@/lib/format/date";
import { formatSalary } from "@/lib/format/npr";
import type { JobCard } from "../queries";
import { acceptsApplications } from "../rules";

export async function JobList({ jobs }: { jobs: JobCard[] }) {
  const [t, locale] = await Promise.all([getTranslations("Jobs"), getLocale()]);

  return (
    <ul className="space-y-3">
      {jobs.map((job) => {
        const salary = formatSalary(job.salaryMin, job.salaryMax, locale);
        return (
          <li key={job.id} className="flex gap-3 rounded-xl border bg-card p-4">
            <Avatar name={job.company.name} avatarKey={job.company.logoKey} size={48} square />
            <div className="min-w-0 space-y-1 text-sm">
              <Link href={`/jobs/${job.slug}`} className="font-medium break-words hover:underline">
                {job.title}
              </Link>
              <p className="break-words">{job.company.name}</p>
              <p className="text-muted-foreground">
                {[
                  job.municipality,
                  job.district?.nameEn,
                  t(`modes.${job.workMode}`),
                  t(`types.${job.employmentType}`),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {salary && <p>{t("perMonth", { salary })}</p>}
              <p className="text-xs text-muted-foreground">
                {acceptsApplications(job)
                  ? t("applyBy", { date: formatDay(job.deadline, locale) })
                  : t("closed")}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
