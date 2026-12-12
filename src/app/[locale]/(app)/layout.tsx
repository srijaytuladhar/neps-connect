import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { ActionButton } from "@/components/forms/action-button";
import { ClientMessages } from "@/components/messages-provider";
import { resendVerification } from "@/features/auth/actions";
import { getCurrentUser } from "@/lib/auth/session";

// Each page calls requireUser() itself, so it knows where to return to after
// login. This layout only adds the reminder to confirm the email address.
export default async function SignedInLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  const t = await getTranslations("Account");

  return (
    <ClientMessages namespaces={["Errors", "Profile", "Company", "Upload", "Connections", "Jobs"]}>
      {user && !user.emailVerified && (
        <div
          role="status"
          className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted p-3 text-sm"
        >
          <span>{t("verifyBanner", { email: user.email })}</span>
          <ActionButton action={resendVerification} variant="outline" doneLabel={t("sent")}>
            {t("resend")}
          </ActionButton>
        </div>
      )}
      {children}
    </ClientMessages>
  );
}
