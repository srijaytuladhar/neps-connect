import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Avatar } from "@/components/avatar";
import { ActionButton } from "@/components/forms/action-button";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { removeCompanyAdmin } from "@/features/company/actions";
import { AddAdminForm, CompanyForm } from "@/features/company/components/company-forms";
import { getCompanyBySlug, getMembers, getMembershipRole } from "@/features/company/queries";
import { canEditCompany, canManageAdmins, canRemoveMember } from "@/features/company/rules";
import { FileUpload } from "@/features/profile/components/file-upload";
import { getProvinces } from "@/features/profile/queries";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/lib/auth/session";
import { storageConfigured } from "@/lib/storage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Company");
  return { title: t("manage"), robots: { index: false } };
}

export default async function ManageCompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await requireUser(`/company/${slug}/manage`);
  const company = await getCompanyBySlug(slug);
  if (!company) notFound();

  const role = await getMembershipRole(company.id, user.id);
  // Non-members get the same answer as for a page that does not exist.
  if (!canEditCompany(role)) notFound();

  const [t, provinces, members] = await Promise.all([
    getTranslations("Company"),
    getProvinces(),
    getMembers(company.id),
  ]);
  const owners = members.filter((m) => m.role === "OWNER").length;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold break-words">{company.name}</h1>
        <Button asChild variant="outline">
          <Link href={`/company/${company.slug}`}>{t("viewPage")}</Link>
        </Button>
      </div>

      <Section title={t("logo")}>
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={company.name} avatarKey={company.logoKey} size={80} square />
          <FileUpload
            purpose="COMPANY_LOGO"
            companyId={company.id}
            label={t("uploadLogo")}
            enabled={storageConfigured()}
          />
        </div>
      </Section>

      <Section title={t("details")}>
        <CompanyForm
          provinces={provinces}
          companyId={company.id}
          values={{
            name: company.name,
            industry: company.industry ?? "",
            size: company.size ?? "",
            website: company.website ?? "",
            about: company.about ?? "",
            districtId: company.districtId ?? "",
            municipality: company.municipality ?? "",
          }}
        />
      </Section>

      <Section title={t("admins")}>
        <ul className="divide-y">
          {members.map((member) => (
            <li
              key={member.user.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
            >
              <span className="min-w-0 break-words">
                <Link href={`/in/${member.user.username}`} className="font-medium underline">
                  {member.user.name}
                </Link>{" "}
                <span className="text-muted-foreground">{t(`roles.${member.role}`)}</span>
              </span>
              {canRemoveMember(role, member.role, owners) && (
                <ActionButton
                  action={removeCompanyAdmin.bind(null, {
                    companyId: company.id,
                    userId: member.user.id,
                  })}
                  confirmLabel={t("confirmRemove")}
                >
                  {t("remove")}
                </ActionButton>
              )}
            </li>
          ))}
        </ul>
        {canManageAdmins(role) && <AddAdminForm companyId={company.id} />}
      </Section>
    </div>
  );
}
