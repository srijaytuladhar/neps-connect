import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { requireCompanyAdmin } from "@/features/job/access";
import { JobForm } from "@/features/job/components/job-form";
import { getJobForEdit } from "@/features/job/queries";
import { toDateValue } from "@/features/job/rules";
import { getProvinces } from "@/features/profile/queries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Jobs"))("edit"), robots: { index: false } };
}

type Props = { params: Promise<{ slug: string; jobId: string }> };

export default async function EditJobPage({ params }: Props) {
  const { slug, jobId } = await params;
  const { company } = await requireCompanyAdmin(slug, `/company/${slug}/jobs/${jobId}/edit`);
  const job = await getJobForEdit(jobId, company.id);
  if (!job) notFound();
  const [t, provinces] = await Promise.all([getTranslations("Jobs"), getProvinces()]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">{t("edit")}</h1>
      <JobForm
        provinces={provinces}
        companyId={company.id}
        companySlug={company.slug}
        jobId={job.id}
        values={{
          title: job.title,
          description: job.description,
          skills: job.skillsText ?? "",
          employmentType: job.employmentType,
          workMode: job.workMode,
          experienceLevel: job.experienceLevel,
          districtId: job.districtId ?? "",
          municipality: job.municipality ?? "",
          salaryMin: job.salaryMin?.toString() ?? "",
          salaryMax: job.salaryMax?.toString() ?? "",
          salaryHidden: job.salaryHidden,
          deadline: toDateValue(job.deadline),
        }}
      />
    </div>
  );
}
