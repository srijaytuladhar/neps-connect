"use client";

import { Bell, Briefcase, Home, MessageSquare, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { logout } from "./actions";
import { appLogo } from "./art";
import { unreadMessages, unreadNotifications } from "./select";
import { currentUser, useStore } from "./store";
import { UserAvatar } from "./ui";

export function Header() {
  const { state, run } = useStore();
  const router = useRouter();
  const path = usePathname();
  const me = currentUser(state);

  const items = [
    { href: "/feed", label: "Feed", icon: Home, count: 0 },
    { href: "/network", label: "Network", icon: Users, count: 0 },
    { href: "/jobs", label: "Jobs", icon: Briefcase, count: 0 },
    {
      href: "/messages",
      label: "Messages",
      icon: MessageSquare,
      count: state && me ? unreadMessages(state, me.id) : 0,
    },
    {
      href: "/notifications",
      label: "Alerts",
      icon: Bell,
      count: state && me ? unreadNotifications(state, me.id) : 0,
    },
  ];

  const companies = state?.companies.filter((c) => me && c.adminIds.includes(me.id)) ?? [];
  const links = me
    ? [
        { href: `/in/${me.username}`, label: "View profile" },
        { href: "/profile/edit", label: "Edit profile" },
        { href: "/analytics", label: "Analytics" },
        ...companies.map((c) => ({ href: `/company/${c.slug}`, label: c.name })),
        { href: "/jobs/saved", label: "Saved jobs" },
        { href: "/applications", label: "My applications" },
        { href: "/company/new", label: "Create a company page" },
        { href: "/settings", label: "Settings" },
      ]
    : [];

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 px-4">
        <Link
          href="/"
          className="flex h-14 items-center gap-2 text-lg font-semibold tracking-tight"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- a generated data URL */}
          <img src={appLogo} alt="" width={26} height={32} />
          NepsConnect
        </Link>
        <span className="rounded bg-muted px-1.5 text-[0.65rem] uppercase">Demo</span>

        {me && (
          <nav aria-label="Main" className="order-last w-full lg:order-none lg:mx-auto lg:w-auto">
            <ul className="flex justify-between gap-1 pb-1 lg:pb-0">
              {items.map(({ href, label, icon: Icon, count }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={path.startsWith(href) ? "page" : undefined}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-lg px-2 py-1.5 text-xs hover:bg-muted lg:min-w-20",
                      path.startsWith(href) && "bg-muted font-medium",
                    )}
                  >
                    <span className="relative">
                      <Icon aria-hidden className="size-4" />
                      {count > 0 && (
                        <span className="absolute -top-2 -right-3 min-w-4 rounded-full bg-destructive px-1 text-center text-[0.65rem] leading-4 text-white">
                          {count}
                        </span>
                      )}
                    </span>
                    {label}
                    {count > 0 && <span className="sr-only">, {count} unread</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <ThemeToggle label="Switch between light and dark theme" />
          {me && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-lg" aria-label="Account menu">
                  <UserAvatar user={me} size={32} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate">{me.name}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {links.map((link) => (
                  <DropdownMenuItem key={link.href} asChild>
                    <Link href={link.href}>{link.label}</Link>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    run(logout());
                    router.push("/");
                  }}
                >
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
}
