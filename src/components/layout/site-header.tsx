import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { HeaderAccount } from "./header-account";
import { MobileMenu } from "./mobile-menu";
import { NavList } from "./nav-list";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  const t = useTranslations("Nav");
  const brand = useTranslations("Metadata")("title");

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4">
        <MobileMenu
          openLabel={t("openMenu")}
          closeLabel={t("closeMenu")}
          title={brand}
          description={t("menuDescription")}
        >
          <nav aria-label={t("label")} className="px-2">
            <NavList className="flex-col" />
          </nav>
        </MobileMenu>

        <Link href="/" className="text-lg font-semibold tracking-tight">
          {brand}
        </Link>

        <nav aria-label={t("label")} className="mx-auto hidden lg:block">
          <NavList />
        </nav>

        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <ThemeToggle label={t("toggleTheme")} />
          <HeaderAccount />
        </div>
      </div>
    </header>
  );
}
