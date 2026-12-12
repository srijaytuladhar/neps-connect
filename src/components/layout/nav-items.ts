import { Bell, Briefcase, Home, MessageSquare, Users, type LucideIcon } from "lucide-react";

export interface NavItem {
  /** Key in the "Nav" messages namespace. */
  key: "feed" | "network" | "jobs" | "messages" | "notifications";
  icon: LucideIcon;
  /** Set by the phase that builds the page. Until then the item is not a link. */
  href?: string;
}

export const navItems: NavItem[] = [
  { key: "feed", icon: Home },
  { key: "network", icon: Users, href: "/network" },
  { key: "jobs", icon: Briefcase, href: "/jobs" },
  { key: "messages", icon: MessageSquare },
  { key: "notifications", icon: Bell },
];
