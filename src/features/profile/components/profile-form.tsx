"use client";

import { useTranslations } from "next-intl";
import { Field, FormError, SubmitButton } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useRouter } from "@/i18n/navigation";
import { updateProfile } from "../actions";
import { profileSchema } from "../schema";
import { LocationFields } from "./location-fields";

interface Props {
  provinces: Parameters<typeof LocationFields>[0]["provinces"];
  values: {
    name: string;
    headline: string;
    about: string;
    phone: string;
    districtId: string;
    municipality: string;
  };
}

export function ProfileForm({ provinces, values }: Props) {
  const t = useTranslations("Profile");
  const router = useRouter();
  const { form, submit, error, saved, pending } = useActionForm({
    schema: profileSchema,
    action: updateProfile,
    defaultValues: values,
    onSuccess: () => router.refresh(),
  });
  const errors = form.formState.errors;

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-4">
      <FormError code={error} />
      <Field id="name" label={t("name")} error={errors.name?.message}>
        <Input id="name" autoComplete="name" {...form.register("name")} />
      </Field>
      <Field id="headline" label={t("headline")} error={errors.headline?.message}>
        <Input id="headline" {...form.register("headline")} />
      </Field>
      <Field id="about" label={t("about")} error={errors.about?.message}>
        <Textarea id="about" rows={5} {...form.register("about")} />
      </Field>
      <LocationFields
        provinces={provinces}
        defaultDistrictId={values.districtId}
        district={form.register("districtId")}
        municipality={form.register("municipality")}
        errors={{
          districtId: errors.districtId?.message,
          municipality: errors.municipality?.message,
        }}
        labels={{
          province: t("province"),
          district: t("district"),
          municipality: t("municipality"),
          choose: t("choose"),
        }}
      />
      <Field id="phone" label={t("phone")} hint={t("phoneHint")} error={errors.phone?.message}>
        <Input id="phone" type="tel" autoComplete="tel" {...form.register("phone")} />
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
