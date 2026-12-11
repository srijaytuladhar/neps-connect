import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";

export async function HomeActions() {
  const [user, t] = await Promise.all([getCurrentUser(), getTranslations("Account")]);

  return (
    <div className="flex flex-wrap justify-center gap-2">
      {user ? (
        <Button asChild size="lg">
          <Link href="/profile/edit">{t("editProfile")}</Link>
        </Button>
      ) : (
        <>
          <Button asChild size="lg">
            <Link href="/register">{t("join")}</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/login">{t("logIn")}</Link>
          </Button>
        </>
      )}
    </div>
  );
}
