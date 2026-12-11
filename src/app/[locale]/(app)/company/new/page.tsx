import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Section } from "@/components/section";
import { CompanyForm } from "@/features/company/components/company-forms";
import { getProvinces } from "@/features/profile/queries";
import { requireUser } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Company"))("newTitle") };
}

export default async function NewCompanyPage() {
  const user = await requireUser("/company/new");
  const [t, provinces] = await Promise.all([getTranslations("Company"), getProvinces()]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">{t("newTitle")}</h1>
      <Section title={t("details")}>
        {user.emailVerified ? (
          <CompanyForm provinces={provinces} />
        ) : (
          <p className="text-sm">{t("verifyFirst")}</p>
        )}
      </Section>
    </div>
  );
}
