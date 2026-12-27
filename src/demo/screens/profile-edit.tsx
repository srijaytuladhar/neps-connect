"use client";

import Link from "next/link";
import { useState } from "react";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { currentMonth } from "@/lib/format/date";
import { ownCover } from "../art";
import { newId, updateMe } from "../actions";
import { readCv, readImage } from "../files";
import type { Session } from "../store";
import type { Education, Experience } from "../types";
import {
  ConfirmButton,
  DistrictOptions,
  Field,
  FilePicker,
  formValues,
  muted,
  Select,
  SignedIn,
  Title,
  UserAvatar,
} from "../ui";
import { monthLabel } from "./profile";

function ExperienceForm({
  value,
  onSave,
  onCancel,
}: {
  value?: Experience;
  onSave: (x: Experience) => void;
  onCancel: () => void;
}) {
  const [error, setError] = useState("");
  return (
    <form
      className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const get = formValues(e.currentTarget);
        const start = get("start");
        const end = get("end") || null;
        if (end && end < start) return setError("The end is before the start.");
        onSave({
          id: value?.id ?? newId(),
          title: get("title"),
          company: get("company"),
          start,
          end,
          description: get("description"),
        });
      }}
    >
      <Field label="Job title">
        <Input name="title" required maxLength={120} defaultValue={value?.title} />
      </Field>
      <Field label="Company">
        <Input name="company" required maxLength={120} defaultValue={value?.company} />
      </Field>
      <Field label="Start month">
        <Input
          type="month"
          name="start"
          required
          max={currentMonth()}
          defaultValue={value?.start}
        />
      </Field>
      <Field label="End month (empty if current)">
        <Input type="month" name="end" max={currentMonth()} defaultValue={value?.end ?? ""} />
      </Field>
      <div className="sm:col-span-2">
        <Field label="Description">
          <Textarea name="description" maxLength={2000} defaultValue={value?.description} />
        </Field>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive sm:col-span-2">
          {error}
        </p>
      )}
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit">Save</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function EducationForm({
  value,
  onSave,
  onCancel,
}: {
  value?: Education;
  onSave: (x: Education) => void;
  onCancel: () => void;
}) {
  return (
    <form
      className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const get = formValues(e.currentTarget);
        onSave({
          id: value?.id ?? newId(),
          school: get("school"),
          degree: get("degree"),
          field: get("field"),
          startYear: Number(get("startYear")) || null,
          endYear: Number(get("endYear")) || null,
        });
      }}
    >
      <Field label="School or university">
        <Input name="school" required maxLength={150} defaultValue={value?.school} />
      </Field>
      <Field label="Degree">
        <Input name="degree" maxLength={100} defaultValue={value?.degree} />
      </Field>
      <Field label="Field of study">
        <Input name="field" maxLength={100} defaultValue={value?.field} />
      </Field>
      <Field label="Start year">
        <Input
          type="number"
          name="startYear"
          min={1950}
          max={2100}
          defaultValue={value?.startYear ?? ""}
        />
      </Field>
      <Field label="End year">
        <Input
          type="number"
          name="endYear"
          min={1950}
          max={2100}
          defaultValue={value?.endYear ?? ""}
        />
      </Field>
      <div className="flex items-end gap-2">
        <Button type="submit">Save</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** A list with add, edit and delete. */
function History<T extends { id: string }>({
  title,
  items,
  describe,
  form: ItemForm,
  onChange,
}: {
  title: string;
  items: T[];
  describe: (item: T) => [string, string];
  form: (props: { value?: T; onSave: (x: T) => void; onCancel: () => void }) => React.ReactNode;
  onChange: (items: T[]) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const close = () => setEditing(null);

  return (
    <Section title={title}>
      {items.map((item) => {
        if (editing === item.id)
          return (
            <ItemForm
              key={item.id}
              value={item}
              onCancel={close}
              onSave={(next) => {
                onChange(items.map((x) => (x.id === next.id ? next : x)));
                close();
              }}
            />
          );
        const [main, detail] = describe(item);
        return (
          <div key={item.id} className="flex flex-wrap items-center gap-2">
            <div className="min-w-0 flex-1 basis-40">
              <p className="font-medium">{main}</p>
              <p className={muted}>{detail}</p>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setEditing(item.id)}>
              Edit
            </Button>
            <ConfirmButton onConfirm={() => onChange(items.filter((x) => x.id !== item.id))}>
              Delete
            </ConfirmButton>
          </div>
        );
      })}
      {editing === "new" ? (
        <ItemForm
          onCancel={close}
          onSave={(next) => {
            onChange([...items, next]);
            close();
          }}
        />
      ) : (
        <Button variant="outline" size="sm" onClick={() => setEditing("new")}>
          Add {title.toLowerCase()}
        </Button>
      )}
    </Section>
  );
}

function ProfileEdit({ me, run }: Session) {
  const [saved, setSaved] = useState(false);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Title
        action={
          <Link href={`/in/${me.username}`} className="text-sm underline">
            View profile
          </Link>
        }
      >
        Edit profile
      </Title>

      <Section title="Photo and cover">
        <div className="flex flex-wrap items-center gap-3">
          <UserAvatar user={me} size={72} />
          <FilePicker
            label="Upload photo"
            accept="image/*"
            onFile={async (f) => run(updateMe({ avatar: await readImage(f, 320) }))}
          />
          {me.avatar && (
            <Button size="sm" variant="ghost" onClick={() => run(updateMe({ avatar: null }))}>
              Remove photo
            </Button>
          )}
          <FilePicker
            label="Upload cover"
            accept="image/*"
            onFile={async (f) => run(updateMe({ cover: await readImage(f, 1280) }))}
          />
          {ownCover(me.cover) && (
            <Button size="sm" variant="ghost" onClick={() => run(updateMe({ cover: null }))}>
              Remove cover
            </Button>
          )}
        </div>
      </Section>

      <Section title="About you">
        <form
          className="grid gap-3"
          onChange={() => setSaved(false)}
          onSubmit={(e) => {
            e.preventDefault();
            const get = formValues(e.currentTarget);
            run(
              updateMe({
                name: get("name") || me.name,
                headline: get("headline"),
                about: get("about"),
                district: get("district"),
                municipality: get("municipality"),
                phone: get("phone"),
              }),
            );
            setSaved(true);
          }}
        >
          <Field label="Full name">
            <Input name="name" required maxLength={100} defaultValue={me.name} />
          </Field>
          <Field label="Headline">
            <Input name="headline" maxLength={160} defaultValue={me.headline} />
          </Field>
          <Field label="About">
            <Textarea name="about" maxLength={2600} defaultValue={me.about} />
          </Field>
          <Field label="District">
            <Select name="district" defaultValue={me.district}>
              <option value="">Choose</option>
              <DistrictOptions />
            </Select>
          </Field>
          <Field label="Municipality">
            <Input name="municipality" maxLength={100} defaultValue={me.municipality} />
          </Field>
          <Field label="Mobile number (only you can see it)">
            <Input
              type="tel"
              name="phone"
              pattern="(\+977)? ?9[78][0-9]{8}"
              title="A Nepali mobile number starting with 98 or 97"
              defaultValue={me.phone}
            />
          </Field>
          <div className="flex items-center gap-3">
            <Button type="submit">Save</Button>
            {saved && (
              <span role="status" className={muted}>
                Saved
              </span>
            )}
          </div>
        </form>
      </Section>

      <History
        title="Experience"
        items={me.experiences}
        form={ExperienceForm}
        describe={(x) => [
          `${x.title} · ${x.company}`,
          `${monthLabel(x.start)} – ${monthLabel(x.end)}`,
        ]}
        onChange={(experiences) => run(updateMe({ experiences }))}
      />
      <History
        title="Education"
        items={me.educations}
        form={EducationForm}
        describe={(e) => [e.school, [e.degree, e.field].filter(Boolean).join(", ")]}
        onChange={(educations) => run(updateMe({ educations }))}
      />

      <Section title="Skills">
        <ul className="flex flex-wrap gap-2">
          {me.skills.map((skill) => (
            <li key={skill} className="rounded-full bg-muted py-1 pr-1 pl-3 text-sm">
              {skill}
              <button
                type="button"
                aria-label={`Remove ${skill}`}
                className="ml-1 rounded-full px-2"
                onClick={() => run(updateMe({ skills: me.skills.filter((x) => x !== skill) }))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const skill = formValues(e.currentTarget)("skill");
            if (skill && !me.skills.some((x) => x.toLowerCase() === skill.toLowerCase()))
              run(updateMe({ skills: [...me.skills, skill] }));
            e.currentTarget.reset();
          }}
        >
          <Input name="skill" aria-label="New skill" placeholder="New skill" maxLength={60} />
          <Button type="submit" variant="outline">
            Add
          </Button>
        </form>
      </Section>

      <Section title="CV">
        <p className={muted}>PDF, up to 2 MB. It is sent when you apply for a job.</p>
        {me.cv && (
          <p className="text-sm">
            {me.cv.dataUrl ? (
              <a href={me.cv.dataUrl} download={me.cv.name} className="underline">
                {me.cv.name}
              </a>
            ) : (
              me.cv.name
            )}
          </p>
        )}
        <FilePicker
          label="Upload CV"
          accept="application/pdf"
          onFile={async (f) => run(updateMe({ cv: await readCv(f) }))}
        />
      </Section>
    </div>
  );
}

export const ProfileEditScreen = () => (
  <SignedIn>{(session) => <ProfileEdit {...session} />}</SignedIn>
);
