import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getApplicants } from "@/features/application/queries";
import { requireCompanyAdmin } from "@/features/job/access";
import { StatusButtons } from "@/features/job/components/job-actions";
import { getJobForEdit } from "@/features/job/queries";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Jobs"))("applicantsTitle"), robots: { index: false } };
}

type Props = { params: Promise<{ slug: string; jobId: string }> };

export default async function ApplicantsPage({ params }: Props) {
  const { slug, jobId } = await params;
  const { company } = await requireCompanyAdmin(slug, `/company/${slug}/jobs/${jobId}/applicants`);
  const job = await getJobForEdit(jobId, company.id);
  if (!job) notFound();
  const [t, applicants] = await Promise.all([getTranslations("Jobs"), getApplicants(job.id)]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold break-words">
        {t("applicantsTitle")} · {job.title}
      </h1>
      {applicants.length === 0 && (
        <p className="text-sm text-muted-foreground">{t("noApplicants")}</p>
      )}
      <ul className="space-y-3">
        {applicants.map((item) => (
          <li key={item.id} className="space-y-2 rounded-xl border bg-card p-4 text-sm">
            <Link href={`/in/${item.user.username}`} className="font-medium break-words underline">
              {item.user.name}
            </Link>
            {item.user.headline && <p className="break-words">{item.user.headline}</p>}
            <p className="font-medium">{t(`statuses.${item.status}`)}</p>
            <a href={`/api/files/cv/${item.cv.id}`} className="block break-all underline">
              {item.cv.fileName}
            </a>
            {item.coverLetter && (
              <p className="break-words whitespace-pre-line">{item.coverLetter}</p>
            )}
            <StatusButtons applicationId={item.id} status={item.status} />
          </li>
        ))}
      </ul>
    </div>
  );
}
