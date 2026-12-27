"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { newId, saveCompany, toggleFollow } from "../actions";
import { readImage } from "../files";
import type { Session } from "../store";
import type { Company } from "../types";
import {
  card,
  CompanyLogo,
  DistrictOptions,
  Empty,
  Field,
  FilePicker,
  formValues,
  muted,
  PersonRow,
  Select,
  SignedIn,
  Title,
} from "../ui";
import { JobCards } from "./jobs";

function CompanyForm({
  company,
  onSave,
}: {
  company?: Company;
  onSave: (fields: Omit<Company, "id" | "slug" | "adminIds">) => void;
}) {
  const [logo, setLogo] = useState(company?.logo ?? null);
  const [name, setName] = useState(company?.name ?? "");

  return (
    <form
      className={`${card} grid gap-3`}
      onSubmit={(e) => {
        e.preventDefault();
        const get = formValues(e.currentTarget);
        onSave({
          name: name.trim(),
          industry: get("industry"),
          about: get("about"),
          website: get("website"),
          district: get("district"),
          logo,
        });
      }}
    >
      <div className="flex items-center gap-3">
        <Avatar name={name || "?"} image={logo} size={56} square />
        <FilePicker
          label="Upload logo"
          accept="image/*"
          onFile={async (f) => setLogo(await readImage(f, 320))}
        />
      </div>
      <Field label="Company name">
        <Input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Industry">
        <Input name="industry" maxLength={80} defaultValue={company?.industry} />
      </Field>
      <Field label="Website">
        <Input
          type="url"
          name="website"
          pattern="https?://.+"
          maxLength={255}
          placeholder="https://example.com"
          defaultValue={company?.website}
        />
      </Field>
      <Field label="District">
        <Select name="district" defaultValue={company?.district ?? "Kathmandu"}>
          <DistrictOptions />
        </Select>
      </Field>
      <Field label="About">
        <Textarea name="about" maxLength={2600} defaultValue={company?.about} />
      </Field>
      <Button type="submit" className="justify-self-start">
        {company ? "Save" : "Create page"}
      </Button>
    </form>
  );
}

function CompanyPage({ s, me, run }: Session) {
  const { slug } = useParams<{ slug: string }>();
  const [editing, setEditing] = useState(false);
  const company = s.companies.find((c) => c.slug === slug);
  if (!company) return <Empty>That company page does not exist.</Empty>;

  const manager = company.adminIds.includes(me.id);
  const followers = s.follows.filter((f) => f.companyId === company.id);
  const following = followers.some((f) => f.userId === me.id);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <section className={`${card} space-y-3`}>
        <CompanyLogo company={company} size={72} />
        <h1 className="text-2xl font-semibold">{company.name}</h1>
        <p className={muted}>
          {[company.industry, company.district, `${followers.length} followers`]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {company.about && <p className="whitespace-pre-wrap">{company.about}</p>}
        {/^https?:\/\//.test(company.website) && (
          <a
            href={company.website}
            target="_blank"
            rel="noreferrer noopener"
            className="block text-sm underline"
          >
            {company.website}
          </a>
        )}
        <div className="flex flex-wrap gap-2">
          {manager ? (
            <>
              <Button size="sm" variant="outline" onClick={() => setEditing(!editing)}>
                {editing ? "Cancel edit" : "Edit page"}
              </Button>
              <Button asChild size="sm">
                <Link href="/jobs/new">Post a job</Link>
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => run(toggleFollow(company.id))}>
              {following ? "Unfollow" : "Follow"}
            </Button>
          )}
        </div>
      </section>

      {editing && manager && (
        <CompanyForm
          company={company}
          onSave={(fields) => {
            run(saveCompany(company.id, fields));
            setEditing(false);
          }}
        />
      )}

      <h2 className="text-lg font-medium">Jobs</h2>
      <JobCards
        s={s}
        jobs={s.jobs.filter((j) => j.companyId === company.id)}
        empty="No jobs posted yet."
      />

      {manager && (
        <section className={`${card} space-y-3`}>
          <h2 className="text-lg font-medium">Page admins</h2>
          {s.users
            .filter((u) => company.adminIds.includes(u.id))
            .map((u) => (
              <PersonRow key={u.id} user={u} />
            ))}
        </section>
      )}
    </div>
  );
}

function NewCompany({ run }: Session) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Title>Create a company page</Title>
      <CompanyForm
        onSave={async (fields) => {
          const id = newId();
          let slug = "";
          await run((state) => {
            saveCompany(id, fields)(state);
            slug = state.companies.find((c) => c.id === id)?.slug ?? "";
          });
          if (slug) router.push(`/company/${slug}`);
        }}
      />
    </div>
  );
}

export const CompanyScreen = () => <SignedIn>{(x) => <CompanyPage {...x} />}</SignedIn>;
export const NewCompanyScreen = () => <SignedIn>{(x) => <NewCompany {...x} />}</SignedIn>;
