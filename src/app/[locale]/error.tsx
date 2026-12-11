"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  const t = useTranslations("Error");

  return (
    <div className="space-y-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">{t("heading")}</h1>
      <p className="text-muted-foreground">{t("body")}</p>
      <Button onClick={() => retry()}>{t("retry")}</Button>
    </div>
  );
}
