import "server-only";
import { ActionEmail } from "@emails/action-email";
import { getTranslations } from "next-intl/server";
import { sendEmail } from "@/lib/email";

export type AuthEmailKind = "verify" | "reset" | "exists";

export async function sendAuthEmail(options: {
  kind: AuthEmailKind;
  to: string;
  url: string;
  locale: string;
}) {
  const { kind, to, url, locale } = options;
  const t = await getTranslations({ locale, namespace: "Email" });

  try {
    await sendEmail({
      to,
      subject: t(`${kind}.subject`),
      element: (
        <ActionEmail
          locale={locale}
          heading={t(`${kind}.heading`)}
          body={t(`${kind}.body`)}
          buttonLabel={t(`${kind}.button`)}
          url={url}
          footer={t("footer")}
        />
      ),
    });
  } catch (error) {
    // No address or link in the log. The user can ask for the email again.
    console.error(
      `email "${kind}" not sent:`,
      error instanceof Error ? error.message : "unknown error",
    );
  }
}
