"use client";

import { useTranslations } from "next-intl";
import { Field, FormError, Select, SubmitButton } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { LocationFields } from "@/features/profile/components/location-fields";
import { useRouter } from "@/i18n/navigation";
import { createJob, reopenJob, updateJob } from "../actions";
import {
  createJobSchema,
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  reopenJobSchema,
  updateJobSchema,
  WORK_MODES,
} from "../schema";

export interface JobValues {
  title: string;
  description: string;
  skills: string;
  employmentType: (typeof EMPLOYMENT_TYPES)[number];
  workMode: (typeof WORK_MODES)[number];
  experienceLevel: (typeof EXPERIENCE_LEVELS)[number];
  districtId: string;
  municipality: string;
  salaryMin: string;
  salaryMax: string;
  salaryHidden: boolean;
  deadline: string;
}

const EMPTY: JobValues = {
  title: "",
  description: "",
  skills: "",
  employmentType: "FULL_TIME",
  workMode: "ONSITE",
  experienceLevel: "ENTRY",
  districtId: "",
  municipality: "",
  salaryMin: "",
  salaryMax: "",
  salaryHidden: false,
  deadline: "",
};

type Provinces = Parameters<typeof LocationFields>[0]["provinces"];

/** Posts a job, or edits one when `jobId` is given. */
export function JobForm(props: {
  provinces: Provinces;
  companyId: string;
  companySlug: string;
  jobId?: string;
  values?: JobValues;
}) {
  const t = useTranslations("Jobs");
  const router = useRouter();
  const values = props.values ?? EMPTY;
  const { jobId, companyId } = props;
  const done = () => router.push(`/company/${props.companySlug}/jobs`);

  const create = useActionForm({
    schema: createJobSchema,
    action: createJob,
    defaultValues: { ...values, companyId },
    onSuccess: done,
  });
  const update = useActionForm({
    schema: updateJobSchema,
    action: updateJob,
    defaultValues: { ...values, jobId: jobId ?? "" },
    onSuccess: done,
  });

  const { submit, error, pending } = jobId ? update : create;
  const register = jobId
    ? (name: keyof JobValues) => update.form.register(name)
    : (name: keyof JobValues) => create.form.register(name);
  const errors = (jobId ? update.form.formState.errors : create.form.formState.errors) as Partial<
    Record<keyof JobValues, { message?: string }>
  >;

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-4">
      <FormError code={error} />
      <Field id="title" label={t("jobTitle")} error={errors.title?.message}>
        <Input id="title" {...register("title")} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="employmentType" label={t("type")}>
          <Select id="employmentType" {...register("employmentType")}>
            {EMPLOYMENT_TYPES.map((v) => (
              <option key={v} value={v}>
                {t(`types.${v}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="workMode" label={t("mode")}>
          <Select id="workMode" {...register("workMode")}>
            {WORK_MODES.map((v) => (
              <option key={v} value={v}>
                {t(`modes.${v}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="experienceLevel" label={t("level")}>
          <Select id="experienceLevel" {...register("experienceLevel")}>
            {EXPERIENCE_LEVELS.map((v) => (
              <option key={v} value={v}>
                {t(`levels.${v}`)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field id="description" label={t("description")} error={errors.description?.message}>
        <Textarea id="description" rows={10} {...register("description")} />
      </Field>
      <Field id="skills" label={t("skills")} hint={t("skillsHint")} error={errors.skills?.message}>
        <Input id="skills" {...register("skills")} />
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
          choose: t("any"),
        }}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="salaryMin" label={t("salaryMin")} error={errors.salaryMin?.message}>
          <Input id="salaryMin" inputMode="numeric" {...register("salaryMin")} />
        </Field>
        <Field id="salaryMax" label={t("salaryMax")} error={errors.salaryMax?.message}>
          <Input id="salaryMax" inputMode="numeric" {...register("salaryMax")} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4" {...register("salaryHidden")} />
        {t("salaryHidden")}
      </label>
      <Field id="deadline" label={t("deadline")} error={errors.deadline?.message}>
        <Input id="deadline" type="date" {...register("deadline")} />
      </Field>
      <SubmitButton pending={pending}>{jobId ? t("saveChanges") : t("publish")}</SubmitButton>
    </form>
  );
}

export function ReopenForm({ jobId }: { jobId: string }) {
  const t = useTranslations("Jobs");
  const router = useRouter();
  const { form, submit, error, pending } = useActionForm({
    schema: reopenJobSchema,
    action: reopenJob,
    defaultValues: { jobId, deadline: "" },
    onSuccess: () => router.refresh(),
  });

  return (
    <form onSubmit={submit} method="post" noValidate className="flex flex-wrap items-end gap-2">
      <FormError code={error} />
      <Field
        id={`deadline-${jobId}`}
        label={t("newDeadline")}
        error={form.formState.errors.deadline?.message}
      >
        <Input id={`deadline-${jobId}`} type="date" {...form.register("deadline")} />
      </Field>
      <SubmitButton pending={pending} variant="outline">
        {t("reopen")}
      </SubmitButton>
    </form>
  );
}
