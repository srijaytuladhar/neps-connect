import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { JobList } from "@/features/job/components/job-list";
import { getSavedJobs } from "@/features/job/queries";
import { requireUser } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Jobs"))("savedTitle") };
}

export default async function SavedJobsPage() {
  const user = await requireUser("/jobs/saved");
  const [t, jobs] = await Promise.all([getTranslations("Jobs"), getSavedJobs(user.id)]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">{t("savedTitle")}</h1>
      {jobs.length > 0 ? (
        <JobList jobs={jobs} />
      ) : (
        <p className="text-sm text-muted-foreground">{t("noSaved")}</p>
      )}
    </div>
  );
}
