import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { navItems } from "./nav-items";

export function NavList({ className }: { className?: string }) {
  const t = useTranslations("Nav");

  return (
    <ul className={cn("flex gap-1", className)}>
      {navItems.map(({ key, icon: Icon, href }) => {
        const content = (
          <>
            <Icon aria-hidden className="size-4" />
            <span>{t(key)}</span>
          </>
        );
        const itemClass = "flex items-center gap-2 rounded-lg px-3 py-2 text-sm";

        return (
          <li key={key}>
            {href ? (
              <Link href={href} className={cn(itemClass, "hover:bg-muted")}>
                {content}
              </Link>
            ) : (
              <span aria-disabled="true" className={cn(itemClass, "text-muted-foreground")}>
                {content}
                <span className="rounded bg-muted px-1.5 text-[0.65rem] uppercase">
                  {t("soon")}
                </span>
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
