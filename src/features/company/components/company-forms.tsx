"use client";

import { useTranslations } from "next-intl";
import { Field, FormError, Select, SubmitButton } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { LocationFields } from "@/features/profile/components/location-fields";
import { useRouter } from "@/i18n/navigation";
import { addCompanyAdmin, createCompany, updateCompany } from "../actions";
import { addAdminSchema, COMPANY_SIZES, createCompanySchema, updateCompanySchema } from "../schema";

export interface CompanyValues {
  name: string;
  industry: string;
  size: "" | (typeof COMPANY_SIZES)[number];
  website: string;
  about: string;
  districtId: string;
  municipality: string;
}

const EMPTY: CompanyValues = {
  name: "",
  industry: "",
  size: "",
  website: "",
  about: "",
  districtId: "",
  municipality: "",
};

type Provinces = Parameters<typeof LocationFields>[0]["provinces"];

/** Creates a page, or edits one when `companyId` is given. */
export function CompanyForm(props: {
  provinces: Provinces;
  companyId?: string;
  values?: CompanyValues;
}) {
  const t = useTranslations("Company");
  const router = useRouter();
  const values = props.values ?? EMPTY;
  const { companyId } = props;

  const create = useActionForm({
    schema: createCompanySchema,
    action: createCompany,
    defaultValues: values,
    onSuccess: (data) => router.push(`/company/${data.slug}`),
  });
  const update = useActionForm({
    schema: updateCompanySchema,
    action: updateCompany,
    defaultValues: { ...values, companyId: companyId ?? "" },
    onSuccess: () => router.refresh(),
  });

  const { submit, error, saved, pending } = companyId ? update : create;
  const register = companyId
    ? (name: keyof CompanyValues) => update.form.register(name)
    : (name: keyof CompanyValues) => create.form.register(name);
  const errors = (
    companyId ? update.form.formState.errors : create.form.formState.errors
  ) as Partial<Record<keyof CompanyValues, { message?: string }>>;

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-4">
      <FormError code={error} />
      <Field id="name" label={t("name")} error={errors.name?.message}>
        <Input id="name" {...register("name")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="industry" label={t("industry")} error={errors.industry?.message}>
          <Input id="industry" {...register("industry")} />
        </Field>
        <Field id="size" label={t("size")}>
          <Select id="size" {...register("size")}>
            <option value="">{t("choose")}</option>
            {COMPANY_SIZES.map((size) => (
              <option key={size} value={size}>
                {t(`sizes.${size}`)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field id="website" label={t("website")} error={errors.website?.message}>
        <Input id="website" inputMode="url" {...register("website")} />
      </Field>
      <Field id="about" label={t("about")} error={errors.about?.message}>
        <Textarea id="about" rows={5} {...register("about")} />
      </Field>
      <LocationFields
        provinces={props.provinces}
        defaultDistrictId={values.districtId}
        district={register("districtId")}
        municipality={register("municipality")}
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
      <div className="flex items-center gap-3">
        <SubmitButton pending={pending}>{companyId ? t("save") : t("create")}</SubmitButton>
        {companyId && saved && (
          <span role="status" className="text-sm text-muted-foreground">
            {t("saved")}
          </span>
        )}
      </div>
    </form>
  );
}

export function AddAdminForm({ companyId }: { companyId: string }) {
  const t = useTranslations("Company");
  const router = useRouter();
  const { form, submit, error, pending } = useActionForm({
    schema: addAdminSchema,
    action: addCompanyAdmin,
    defaultValues: { companyId, username: "" },
    onSuccess: () => {
      form.reset({ companyId, username: "" });
      router.refresh();
    },
  });

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-3">
      <FormError code={error} />
      <Field
        id="username"
        label={t("adminUsername")}
        hint={t("adminHint")}
        error={form.formState.errors.username?.message}
      >
        <Input id="username" autoCapitalize="none" {...form.register("username")} />
      </Field>
      <SubmitButton pending={pending} variant="outline">
        {t("addAdmin")}
      </SubmitButton>
    </form>
  );
}
