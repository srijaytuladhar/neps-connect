import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AuthCard } from "@/features/auth/components/auth-card";
import { LoginForm } from "@/features/auth/components/auth-forms";
import { GoogleButton } from "@/features/auth/components/google-button";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/safe-path";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Auth"))("logIn") };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const target = safeNextPath(next);
  if (await getCurrentUser()) redirect(target);
  const t = await getTranslations("Auth");

  return (
    <AuthCard title={t("logIn")}>
      {/* Auth.js sends failed Google sign-ins here with ?error= */}
      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error === "OAuthAccountNotLinked" ? t("googleNotLinked") : t("googleFailed")}
        </p>
      )}
      <LoginForm next={target} />
      <GoogleButton next={target} />
      <p className="text-sm">
        {t("noAccount")}{" "}
        <Link href="/register" className="font-medium underline underline-offset-4">
          {t("join")}
        </Link>
      </p>
    </AuthCard>
  );
}
