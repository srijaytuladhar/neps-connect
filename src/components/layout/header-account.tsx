import { getTranslations } from "next-intl/server";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { logout } from "@/features/auth/actions";
import { getMyCompanies } from "@/features/company/queries";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { AccountMenu } from "./account-menu";

/** Sign-in buttons for visitors, an account menu for members. */
export async function HeaderAccount() {
  const [user, t] = await Promise.all([getCurrentUser(), getTranslations("Account")]);

  if (!user) {
    return (
      <>
        <Button asChild variant="ghost">
          <Link href="/login">{t("logIn")}</Link>
        </Button>
        <Button asChild>
          <Link href="/register">{t("join")}</Link>
        </Button>
      </>
    );
  }

  const companies = await getMyCompanies(user.id);
  return (
    <AccountMenu
      openLabel={t("menu")}
      name={user.name}
      logoutLabel={t("logOut")}
      logout={logout}
      trigger={<Avatar name={user.name} avatarKey={user.avatarKey} image={user.image} size={32} />}
      links={[
        { href: `/in/${user.username}`, label: t("viewProfile") },
        { href: "/profile/edit", label: t("editProfile") },
        ...companies.map(({ company }) => ({
          href: `/company/${company.slug}`,
          label: company.name,
        })),
        { href: "/jobs/saved", label: t("savedJobs") },
        { href: "/applications", label: t("applications") },
        { href: "/company/new", label: t("createCompany") },
        { href: "/settings", label: t("settings") },
      ]}
    />
  );
}
