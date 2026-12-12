"use client";

import { useTranslations } from "next-intl";
import { ActionButton } from "@/components/forms/action-button";
import { changeApplicationStatus } from "@/features/application/actions";
import { nextStatuses, type ApplicationStatus } from "@/features/application/rules";
import { closeJob, saveJob, unsaveJob } from "../actions";

export function SaveJobButton({ jobId, saved }: { jobId: string; saved: boolean }) {
  const t = useTranslations("Jobs");
  return (
    <ActionButton variant="outline" action={() => (saved ? unsaveJob : saveJob)({ jobId })}>
      {saved ? t("unsave") : t("save")}
    </ActionButton>
  );
}

export function CloseJobButton({ jobId }: { jobId: string }) {
  const t = useTranslations("Jobs");
  return (
    <ActionButton
      variant="outline"
      confirmLabel={t("confirmClose")}
      action={() => closeJob({ jobId })}
    >
      {t("close")}
    </ActionButton>
  );
}

export function StatusButtons(props: { applicationId: string; status: ApplicationStatus }) {
  const t = useTranslations("Jobs");
  return (
    <div className="flex flex-wrap gap-2">
      {nextStatuses(props.status).map((status) => (
        <ActionButton
          key={status}
          variant={status === "REJECTED" ? "ghost" : "outline"}
          confirmLabel={status === "REJECTED" ? t("confirmReject") : undefined}
          action={() => changeApplicationStatus({ applicationId: props.applicationId, status })}
        >
          {t(`move.${status as "SHORTLISTED" | "INTERVIEW" | "OFFERED" | "REJECTED"}`)}
        </ActionButton>
      ))}
    </div>
  );
}
