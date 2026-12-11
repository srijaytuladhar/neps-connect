"use client";

import { Pencil, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { ActionButton } from "@/components/forms/action-button";
import { Field, FormError, Select, SubmitButton } from "@/components/forms/fields";
import { useActionForm } from "@/components/forms/use-action-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useRouter } from "@/i18n/navigation";
import type { ActionResult } from "@/lib/action-core";
import { deleteEducation, deleteExperience, saveEducation, saveExperience } from "../actions";
import { educationSchema, experienceSchema } from "../schema";

export interface ExperienceItem {
  id: string;
  title: string;
  companyName: string;
  employmentType: "" | "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP";
  startMonth: string;
  endMonth: string;
  description: string;
  period: string;
}

export interface EducationItem {
  id: string;
  school: string;
  degree: string;
  field: string;
  startYear: string;
  endYear: string;
}

/** List of entries; one at a time can be opened in a form. */
function EntryList<T extends { id: string }>(props: {
  items: T[];
  addLabel: string;
  summary: (item: T) => ReactNode;
  remove: (input: { id: string }) => Promise<ActionResult<unknown>>;
  renderForm: (item: T | null, close: () => void) => ReactNode;
}) {
  const t = useTranslations("Profile");
  const [editing, setEditing] = useState<string | null>(null);
  const close = () => setEditing(null);

  return (
    <div className="space-y-3">
      <ul className="divide-y">
        {props.items.map((item) => (
          <li key={item.id} className="py-3">
            {editing === item.id ? (
              props.renderForm(item, close)
            ) : (
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 text-sm break-words">{props.summary(item)}</div>
                <div className="flex gap-1">
                  <Button type="button" variant="ghost" onClick={() => setEditing(item.id)}>
                    <Pencil aria-hidden />
                    {t("edit")}
                  </Button>
                  <ActionButton
                    action={() => props.remove({ id: item.id })}
                    confirmLabel={t("confirmDelete")}
                  >
                    {t("delete")}
                  </ActionButton>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      {editing === "new" ? (
        props.renderForm(null, close)
      ) : (
        <Button type="button" variant="outline" onClick={() => setEditing("new")}>
          <Plus aria-hidden />
          {props.addLabel}
        </Button>
      )}
    </div>
  );
}

function FormButtons({ pending, onCancel }: { pending: boolean; onCancel: () => void }) {
  const t = useTranslations("Profile");
  return (
    <div className="flex gap-2">
      <SubmitButton pending={pending}>{t("save")}</SubmitButton>
      <Button type="button" variant="ghost" size="lg" onClick={onCancel}>
        {t("cancel")}
      </Button>
    </div>
  );
}

function ExperienceForm({ item, close }: { item: ExperienceItem | null; close: () => void }) {
  const t = useTranslations("Profile");
  const router = useRouter();
  const { form, submit, error, pending } = useActionForm({
    schema: experienceSchema,
    action: saveExperience,
    defaultValues: {
      id: item?.id,
      title: item?.title ?? "",
      companyName: item?.companyName ?? "",
      employmentType: item?.employmentType ?? "",
      startMonth: item?.startMonth ?? "",
      endMonth: item?.endMonth ?? "",
      description: item?.description ?? "",
    },
    onSuccess: () => {
      router.refresh();
      close();
    },
  });
  const errors = form.formState.errors;
  const types = ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP"] as const;

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-4 rounded-lg border p-4">
      <FormError code={error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="title" label={t("jobTitle")} error={errors.title?.message}>
          <Input id="title" {...form.register("title")} />
        </Field>
        <Field id="companyName" label={t("company")} error={errors.companyName?.message}>
          <Input id="companyName" {...form.register("companyName")} />
        </Field>
        <Field id="startMonth" label={t("startMonth")} error={errors.startMonth?.message}>
          <Input id="startMonth" type="month" {...form.register("startMonth")} />
        </Field>
        <Field
          id="endMonth"
          label={t("endMonth")}
          hint={t("endMonthHint")}
          error={errors.endMonth?.message}
        >
          <Input id="endMonth" type="month" {...form.register("endMonth")} />
        </Field>
        <Field id="employmentType" label={t("employmentType")}>
          <Select id="employmentType" {...form.register("employmentType")}>
            <option value="">{t("choose")}</option>
            {types.map((type) => (
              <option key={type} value={type}>
                {t(`types.${type}`)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field id="description" label={t("description")} error={errors.description?.message}>
        <Textarea id="description" rows={3} {...form.register("description")} />
      </Field>
      <FormButtons pending={pending} onCancel={close} />
    </form>
  );
}

export function ExperienceSection({ items }: { items: ExperienceItem[] }) {
  const t = useTranslations("Profile");

  return (
    <EntryList
      items={items}
      addLabel={t("addExperience")}
      remove={deleteExperience}
      summary={(item) => (
        <>
          <p className="font-medium">{item.title}</p>
          <p>{item.companyName}</p>
          <p className="text-muted-foreground">{item.period}</p>
        </>
      )}
      renderForm={(item, close) => <ExperienceForm item={item} close={close} />}
    />
  );
}

function EducationForm({ item, close }: { item: EducationItem | null; close: () => void }) {
  const t = useTranslations("Profile");
  const router = useRouter();
  const { form, submit, error, pending } = useActionForm({
    schema: educationSchema,
    action: saveEducation,
    defaultValues: {
      id: item?.id,
      school: item?.school ?? "",
      degree: item?.degree ?? "",
      field: item?.field ?? "",
      startYear: item?.startYear ?? "",
      endYear: item?.endYear ?? "",
    },
    onSuccess: () => {
      router.refresh();
      close();
    },
  });
  const errors = form.formState.errors;

  return (
    <form onSubmit={submit} method="post" noValidate className="space-y-4 rounded-lg border p-4">
      <FormError code={error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="school" label={t("school")} error={errors.school?.message}>
          <Input id="school" {...form.register("school")} />
        </Field>
        <Field id="degree" label={t("degree")} error={errors.degree?.message}>
          <Input id="degree" {...form.register("degree")} />
        </Field>
        <Field id="field" label={t("fieldOfStudy")} error={errors.field?.message}>
          <Input id="field" {...form.register("field")} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field id="startYear" label={t("startYear")} error={errors.startYear?.message}>
            <Input id="startYear" inputMode="numeric" {...form.register("startYear")} />
          </Field>
          <Field id="endYear" label={t("endYear")} error={errors.endYear?.message}>
            <Input id="endYear" inputMode="numeric" {...form.register("endYear")} />
          </Field>
        </div>
      </div>
      <FormButtons pending={pending} onCancel={close} />
    </form>
  );
}

export function EducationSection({ items }: { items: EducationItem[] }) {
  const t = useTranslations("Profile");

  return (
    <EntryList
      items={items}
      addLabel={t("addEducation")}
      remove={deleteEducation}
      summary={(item) => (
        <>
          <p className="font-medium">{item.school}</p>
          <p>{[item.degree, item.field].filter(Boolean).join(", ")}</p>
          <p className="text-muted-foreground">
            {[item.startYear, item.endYear].filter(Boolean).join(" – ")}
          </p>
        </>
      )}
      renderForm={(item, close) => <EducationForm item={item} close={close} />}
    />
  );
}
