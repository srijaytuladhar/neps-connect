import type { ReactNode } from "react";
import { ClientMessages } from "@/components/messages-provider";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <ClientMessages namespaces={["Auth", "Errors"]}>{children}</ClientMessages>;
}
