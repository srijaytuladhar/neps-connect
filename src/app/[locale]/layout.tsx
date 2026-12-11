import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider, useMessages, useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ThemeProvider } from "next-themes";
import { use, type ReactNode } from "react";
import { SiteHeader } from "@/components/layout/site-header";
import { routing } from "@/i18n/routing";
import "../globals.css";

type Props = { children: ReactNode; params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
    title: { default: t("title"), template: t("titleTemplate") },
    description: t("description"),
  };
}

function Shell({ children }: { children: ReactNode }) {
  const nav = useTranslations("Nav");
  const footer = useTranslations("Footer");

  return (
    <>
      <a
        href="#content"
        className="sr-only z-50 rounded-lg border bg-background px-3 py-2 focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        {nav("skipToContent")}
      </a>
      <SiteHeader />
      <main id="content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {children}
      </main>
      <footer className="border-t px-4 py-6 text-center text-sm text-muted-foreground">
        {footer("note")}
      </footer>
    </>
  );
}

export default function LocaleLayout({ children, params }: Props) {
  const { locale } = use(params);
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  // Only namespaces used by client components are sent to the browser;
  // others receive their strings as props.
  const { Error: errorMessages } = useMessages();

  return (
    // next-themes sets the theme class before React loads, hence the suppression.
    <html lang={locale} className="h-full antialiased" suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <NextIntlClientProvider messages={{ Error: errorMessages }}>
            <Shell>{children}</Shell>
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
