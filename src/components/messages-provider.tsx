import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";

type Namespace = "Auth" | "Errors" | "Profile" | "Company" | "Upload" | "Error" | "Connections" | "Jobs";

/** Sends only the listed message namespaces to the client components below. */
export async function ClientMessages({
  namespaces,
  children,
}: {
  namespaces: Namespace[];
  children: ReactNode;
}) {
  const all = await getMessages();
  const picked = Object.fromEntries(
    // "Error" is the error boundary's strings, kept available inside nested providers.
    [...namespaces, "Error" as const].map((name) => [name, all[name]]),
  );

  return <NextIntlClientProvider messages={picked}>{children}</NextIntlClientProvider>;
}
