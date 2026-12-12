import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requireCompanyAdmin } from "@/features/job/access";
import { JobForm } from "@/features/job/components/job-form";
import { getProvinces } from "@/features/profile/queries";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Jobs"))("post"), robots: { index: false } };
}

export default async function NewJobPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { user, company } = await requireCompanyAdmin(slug, `/company/${slug}/jobs/new`);
  const [t, provinces] = await Promise.all([getTranslations("Jobs"), getProvinces()]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">{t("post")}</h1>
      {user.emailVerified ? (
        <JobForm provinces={provinces} companyId={company.id} companySlug={company.slug} />
      ) : (
        <p className="text-sm">{t("verifyFirst")}</p>
      )}
    </div>
  );
}
