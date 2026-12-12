import { BadgeCheck } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Avatar } from "@/components/avatar";
import { ClientMessages } from "@/components/messages-provider";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { FollowButton } from "@/features/connection/components/connection-actions";
import { countFollowers, isFollowingCompany } from "@/features/connection/queries";
import { JobList } from "@/features/job/components/job-list";
import { getOpenCompanyJobs } from "@/features/job/queries";
import { getCompanyBySlug, getMembershipRole } from "@/features/company/queries";
import { canEditCompany } from "@/features/company/rules";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const company = await getCompanyBySlug((await params).slug);
  if (!company) return {};
  const description = company.about?.slice(0, 160) ?? company.industry ?? undefined;

  return {
    title: company.name,
    description,
    alternates: { canonical: `/company/${company.slug}` },
    openGraph: { title: company.name, description, url: `/company/${company.slug}` },
  };
}

export default async function CompanyPage({ params }: Props) {
  const company = await getCompanyBySlug((await params).slug);
  if (!company) notFound();

  const [viewer, t] = await Promise.all([getCurrentUser(), getTranslations("Company")]);
  const [jobs, tj, role, following, followers, tc] = await Promise.all([
    getOpenCompanyJobs(company.id),
    getTranslations("Jobs"),
    viewer ? getMembershipRole(company.id, viewer.id) : null,
    viewer ? isFollowingCompany(viewer.id, company.id) : false,
    countFollowers(company.id),
    getTranslations("Connections"),
  ]);
  const location = [
    company.municipality,
    company.district?.nameEn,
    company.district?.province.nameEn,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-3 rounded-xl border bg-card p-4 sm:p-6">
        <Avatar name={company.name} avatarKey={company.logoKey} size={80} square />
        <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold break-words">
          {company.name}
          {company.verifiedAt && <BadgeCheck className="size-5" aria-label={t("verified")} />}
        </h1>
        <p className="text-sm text-muted-foreground">
          {[company.industry, company.size && t(`sizes.${company.size}`), location]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {company.website && (
          <a
            href={company.website}
            rel="nofollow noopener noreferrer"
            target="_blank"
            className="block text-sm break-all underline underline-offset-4"
          >
            {company.website}
          </a>
        )}
        <p className="text-sm text-muted-foreground">{tc("followers", { count: followers })}</p>
        {viewer && (
          <ClientMessages namespaces={["Errors", "Connections"]}>
            <FollowButton companyId={company.id} following={following} />
          </ClientMessages>
        )}
        {canEditCompany(role) && (
          <Button asChild variant="outline">
            <Link href={`/company/${company.slug}/manage`}>{t("manage")}</Link>
          </Button>
        )}
      </header>

      {company.about && (
        <Section title={t("about")}>
          <p className="text-sm break-words whitespace-pre-line">{company.about}</p>
        </Section>
      )}
      {(jobs.length > 0 || canEditCompany(role)) && (
        <Section title={tj("openJobs")}>
          {canEditCompany(role) && (
            <Button asChild variant="outline">
              <Link href={`/company/${company.slug}/jobs`}>{tj("manageTitle")}</Link>
            </Button>
          )}
          <JobList jobs={jobs} />
        </Section>
      )}
    </div>
  );
}
