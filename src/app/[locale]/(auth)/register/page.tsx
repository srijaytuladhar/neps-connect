import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AuthCard } from "@/features/auth/components/auth-card";
import { RegisterForm } from "@/features/auth/components/auth-forms";
import { GoogleButton } from "@/features/auth/components/google-button";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Auth"))("createAccount") };
}

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/profile/edit");
  const t = await getTranslations("Auth");

  return (
    <AuthCard title={t("createAccount")}>
      <RegisterForm />
      <GoogleButton />
      <p className="text-sm">
        {t("haveAccount")}{" "}
        <Link href="/login" className="font-medium underline underline-offset-4">
          {t("logIn")}
        </Link>
      </p>
    </AuthCard>
  );
}
