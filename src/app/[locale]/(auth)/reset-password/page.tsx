import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AuthCard } from "@/features/auth/components/auth-card";
import { ResetPasswordForm } from "@/features/auth/components/auth-forms";
import { Link } from "@/i18n/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth");
  // The token is in the URL: keep this page out of search engines.
  return { title: t("resetTitle"), robots: { index: false }, referrer: "no-referrer" };
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const t = await getTranslations("Auth");

  return (
    <AuthCard title={t("resetTitle")}>
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <Link href="/forgot-password" className="text-sm underline underline-offset-4">
          {t("sendResetLink")}
        </Link>
      )}
    </AuthCard>
  );
}
