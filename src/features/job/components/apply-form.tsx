"use client";

import { useTranslations } from "next-intl";
import { Field, FormError, SubmitButton } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { Textarea } from "@/components/ui/textarea";
import { applyToJob } from "@/features/application/actions";
import { applySchema } from "@/features/application/schema";
import { useRouter } from "@/i18n/navigation";

export function ApplyForm({ jobId, cvName }: { jobId: string; cvName: string }) {
  const t = useTranslations("Jobs");
  const router = useRouter();
  const { form, submit, error, pending } = useActionForm({
    schema: applySchema,
    action: applyToJob,
    defaultValues: { jobId, coverLetter: "" },
    onSuccess: () => router.refresh(),
  });

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-3">
      <FormError code={error} />
      <p className="text-sm break-words">{t("usingCv", { name: cvName })}</p>
      <Field
        id="coverLetter"
        label={t("coverLetter")}
        error={form.formState.errors.coverLetter?.message}
      >
        <Textarea id="coverLetter" rows={5} {...form.register("coverLetter")} />
      </Field>
      <SubmitButton pending={pending}>{t("apply")}</SubmitButton>
    </form>
  );
}
