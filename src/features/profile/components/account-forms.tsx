"use client";

import { useTranslations } from "next-intl";
import { Field, FormError, SubmitButton } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { Input } from "@/components/ui/input";
import { useRouter } from "@/i18n/navigation";
import { deleteAccount, updateUsername } from "../actions";
import { deleteAccountSchema, usernameSchema } from "../schema";

export function UsernameForm({ username }: { username: string }) {
  const t = useTranslations("Profile");
  const router = useRouter();
  const { form, submit, error, saved, pending } = useActionForm({
    schema: usernameSchema,
    action: updateUsername,
    defaultValues: { username },
    onSuccess: () => router.refresh(),
  });

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-3">
      <FormError code={error} />
      <Field
        id="username"
        label={t("username")}
        hint={t("usernameHint")}
        error={form.formState.errors.username?.message}
      >
        <Input id="username" autoCapitalize="none" {...form.register("username")} />
      </Field>
      <div className="flex items-center gap-3">
        <SubmitButton pending={pending}>{t("save")}</SubmitButton>
        {saved && (
          <span role="status" className="text-sm text-muted-foreground">
            {t("saved")}
          </span>
        )}
      </div>
    </form>
  );
}

export function DeleteAccountForm({ username }: { username: string }) {
  const t = useTranslations("Profile");
  const { form, submit, error, pending } = useActionForm({
    schema: deleteAccountSchema,
    action: deleteAccount,
    defaultValues: { confirm: "" },
  });

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("deleteWarning")}</p>
      <FormError code={error} />
      <Field
        id="confirm"
        label={t("deleteConfirmLabel", { username })}
        error={form.formState.errors.confirm?.message}
      >
        <Input id="confirm" autoComplete="off" {...form.register("confirm")} />
      </Field>
      <SubmitButton pending={pending} variant="destructive">
        {t("deleteAccount")}
      </SubmitButton>
    </form>
  );
}
