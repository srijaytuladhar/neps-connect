"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { nextStatuses } from "@/features/application/rules";
import { acceptsApplications, deadlineFromDate, toDateValue } from "@/features/job/rules";
import { formatDay } from "@/lib/format/date";
import { formatSalary } from "@/lib/format/npr";
import { apply, moveApplication, newId, saveJob, setJobStatus, toggleSaved } from "../actions";
import type { Session } from "../store";
import {
  EMPLOYMENT_TYPES,
  LEVELS,
  STATUS_LABELS,
  WORK_MODES,
  type Job,
  type State,
} from "../types";
import {
  card,
  CompanyLogo,
  ConfirmButton,
  DistrictOptions,
  Empty,
  Field,
  formValues,
  muted,
  Options,
  PersonRow,
  Select,
  SignedIn,
  Title,
} from "../ui";

const salaryText = (job: Job) => {
  const amount = job.salaryHidden ? null : formatSalary(job.salaryMin, job.salaryMax, "en");
  return amount && `${amount} per month`;
};

export const isOpen = (job: Job) =>
  acceptsApplications({ status: job.status, deadline: new Date(job.deadline) });

export function JobCards({ s, jobs, empty }: { s: State; jobs: Job[]; empty: string }) {
  if (jobs.length === 0) return <Empty>{empty}</Empty>;
  return (
    <ul className="space-y-3">
      {jobs.map((job) => {
        const company = s.companies.find((c) => c.id === job.companyId)!;
        return (
          <li key={job.id}>
            <Link href={`/jobs/${job.id}`} className={`${card} flex gap-3 hover:bg-muted`}>
              <CompanyLogo company={company} />
              <span className="min-w-0">
                <span className="block font-medium">{job.title}</span>
                <span className="block text-sm">{company.name}</span>
                <span className={`${muted} block`}>
                  {[
                    job.district,
                    WORK_MODES[job.workMode],
                    EMPLOYMENT_TYPES[job.employmentType],
                    salaryText(job),
                    isOpen(job) ? null : "Closed",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function JobList({ s }: Session) {
  const [filter, setFilter] = useState({
    q: "",
    district: "",
    type: "",
    mode: "",
    level: "",
    min: "",
  });
  const set = (key: keyof typeof filter) => (e: { target: { value: string } }) =>
    setFilter({ ...filter, [key]: e.target.value });
  const q = filter.q.trim().toLowerCase();
  const min = Number(filter.min);

  const jobs = s.jobs
    .filter(
      (j) =>
        isOpen(j) &&
        (!q || `${j.title} ${j.skills} ${j.description}`.toLowerCase().includes(q)) &&
        (!filter.district || j.district === filter.district) &&
        (!filter.type || j.employmentType === filter.type) &&
        (!filter.mode || j.workMode === filter.mode) &&
        (!filter.level || j.level === filter.level) &&
        // Hidden salaries are left out, so a filter cannot reveal them.
        (!min || (!j.salaryHidden && (j.salaryMax ?? j.salaryMin ?? 0) >= min)),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Title
        action={
          <Button asChild>
            <Link href="/jobs/new">Post a job</Link>
          </Button>
        }
      >
        Jobs
      </Title>
      <div className={`${card} grid gap-3 sm:grid-cols-3`}>
        <div className="sm:col-span-3">
          <Input
            type="search"
            aria-label="Title, skill or keyword"
            placeholder="Title, skill or keyword"
            value={filter.q}
            onChange={set("q")}
          />
        </div>
        <Field label="District">
          <Select value={filter.district} onChange={set("district")}>
            <option value="">Any</option>
            <DistrictOptions />
          </Select>
        </Field>
        <Field label="Job type">
          <Select value={filter.type} onChange={set("type")}>
            <option value="">Any</option>
            <Options values={EMPLOYMENT_TYPES} />
          </Select>
        </Field>
        <Field label="Work mode">
          <Select value={filter.mode} onChange={set("mode")}>
            <option value="">Any</option>
            <Options values={WORK_MODES} />
          </Select>
        </Field>
        <Field label="Experience level">
          <Select value={filter.level} onChange={set("level")}>
            <option value="">Any</option>
            <Options values={LEVELS} />
          </Select>
        </Field>
        <Field label="Minimum salary (NPR)">
          <Input type="number" min={0} value={filter.min} onChange={set("min")} />
        </Field>
      </div>
      <JobCards s={s} jobs={jobs} empty="No open jobs match this search." />
    </div>
  );
}

function JobForm({
  companyId,
  job,
  onSave,
}: {
  companyId: string;
  job?: Job;
  onSave: (job: Job) => void;
}) {
  const [error, setError] = useState("");
  return (
    <form
      className={`${card} grid gap-3 sm:grid-cols-2`}
      onSubmit={(e) => {
        e.preventDefault();
        const get = formValues(e.currentTarget);
        const salaryMin = Number(get("salaryMin")) || null;
        const salaryMax = Number(get("salaryMax")) || null;
        const deadline = deadlineFromDate(get("deadline"));
        if (salaryMin && salaryMax && salaryMax < salaryMin)
          return setError("The maximum salary is below the minimum.");
        if (deadline.getTime() < Date.now()) return setError("Choose today or a later date.");
        onSave({
          id: job?.id ?? newId(),
          companyId,
          title: get("title"),
          description: get("description"),
          skills: get("skills"),
          employmentType: get("employmentType") as Job["employmentType"],
          workMode: get("workMode") as Job["workMode"],
          level: get("level") as Job["level"],
          district: get("district"),
          salaryMin,
          salaryMax,
          salaryHidden: get("salaryHidden") === "on",
          deadline: deadline.toISOString(),
          status: job?.status ?? "OPEN",
          createdAt: job?.createdAt ?? new Date().toISOString(),
        });
      }}
    >
      <div className="sm:col-span-2">
        <Field label="Job title">
          <Input name="title" required maxLength={150} defaultValue={job?.title} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Description">
          <Textarea name="description" required maxLength={10000} defaultValue={job?.description} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Skills (separate with commas)">
          <Input name="skills" maxLength={1000} defaultValue={job?.skills} />
        </Field>
      </div>
      <Field label="Job type">
        <Select name="employmentType" defaultValue={job?.employmentType}>
          <Options values={EMPLOYMENT_TYPES} />
        </Select>
      </Field>
      <Field label="Work mode">
        <Select name="workMode" defaultValue={job?.workMode}>
          <Options values={WORK_MODES} />
        </Select>
      </Field>
      <Field label="Experience level">
        <Select name="level" defaultValue={job?.level}>
          <Options values={LEVELS} />
        </Select>
      </Field>
      <Field label="District">
        <Select name="district" defaultValue={job?.district ?? "Kathmandu"}>
          <DistrictOptions />
        </Select>
      </Field>
      <Field label="Lowest salary (NPR per month)">
        <Input type="number" name="salaryMin" min={0} defaultValue={job?.salaryMin ?? ""} />
      </Field>
      <Field label="Highest salary (NPR per month)">
        <Input type="number" name="salaryMax" min={0} defaultValue={job?.salaryMax ?? ""} />
      </Field>
      <Field label="Last day to apply">
        <Input
          type="date"
          name="deadline"
          required
          min={toDateValue(new Date())}
          defaultValue={job ? toDateValue(new Date(job.deadline)) : ""}
        />
      </Field>
      <label className="flex items-center gap-2 self-end pb-2 text-sm">
        <input type="checkbox" name="salaryHidden" defaultChecked={job?.salaryHidden} />
        Hide salary
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive sm:col-span-2">
          {error}
        </p>
      )}
      <div className="sm:col-span-2">
        <Button type="submit">{job ? "Save changes" : "Publish job"}</Button>
      </div>
    </form>
  );
}

function NewJob({ s, me, run }: Session) {
  const router = useRouter();
  const companies = s.companies.filter((c) => c.adminIds.includes(me.id));
  const [companyId, setCompanyId] = useState(companies[0]?.id ?? "");

  if (!companyId)
    return (
      <Empty>
        <Link href="/company/new" className="underline">
          Create a company page
        </Link>{" "}
        before posting a job.
      </Empty>
    );
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Title>Post a job</Title>
      {companies.length > 1 && (
        <Field label="Company">
          <Select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <JobForm
        companyId={companyId}
        onSave={async (job) => {
          await run(saveJob(job));
          router.push(`/jobs/${job.id}`);
        }}
      />
    </div>
  );
}

function Applicants({ s, me, run, job }: Session & { job: Job }) {
  const applications = s.applications.filter((a) => a.jobId === job.id);
  return (
    <section className={`${card} space-y-4`}>
      <h2 className="text-lg font-medium">Applicants ({applications.length})</h2>
      {applications.length === 0 && <Empty>Nobody has applied yet.</Empty>}
      {applications.map((a) => {
        const user = s.users.find((u) => u.id === a.userId)!;
        return (
          <div key={a.id} className="space-y-2 border-t pt-3">
            <PersonRow user={user}>
              <span className="rounded-full bg-muted px-3 py-1 text-sm">
                {STATUS_LABELS[a.status]}
              </span>
            </PersonRow>
            {a.coverLetter && <p className="text-sm whitespace-pre-wrap">{a.coverLetter}</p>}
            <p className={muted}>
              {a.cv.dataUrl ? (
                <a href={a.cv.dataUrl} download={a.cv.name} className="underline">
                  {a.cv.name}
                </a>
              ) : (
                `${a.cv.name} (sample, no file)`
              )}
            </p>
            {a.userId !== me.id && (
              <div className="flex flex-wrap gap-2">
                {nextStatuses(a.status).map((to) =>
                  to === "REJECTED" ? (
                    <ConfirmButton key={to} onConfirm={() => run(moveApplication(a.id, to))}>
                      Reject
                    </ConfirmButton>
                  ) : (
                    <Button
                      key={to}
                      size="sm"
                      variant="outline"
                      onClick={() => run(moveApplication(a.id, to))}
                    >
                      Move to {STATUS_LABELS[to].toLowerCase()}
                    </Button>
                  ),
                )}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}

function JobDetail(session: Session) {
  const { s, me, run } = session;
  const { id } = useParams<{ id: string }>();
  const [editing, setEditing] = useState(false);
  const [letter, setLetter] = useState("");
  const job = s.jobs.find((j) => j.id === id);
  if (!job) return <Empty>That job no longer exists.</Empty>;

  const company = s.companies.find((c) => c.id === job.companyId)!;
  const manager = company.adminIds.includes(me.id);
  const application = s.applications.find((a) => a.jobId === job.id && a.userId === me.id);
  const saved = s.savedJobs.some((x) => x.jobId === job.id && x.userId === me.id);
  const open = isOpen(job);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <section className={`${card} space-y-3`}>
        <CompanyLogo company={company} size={56} />
        <h1 className="text-2xl font-semibold">{job.title}</h1>
        <p>
          <Link href={`/company/${company.slug}`} className="underline">
            {company.name}
          </Link>
        </p>
        <p className={muted}>
          {[
            job.district,
            WORK_MODES[job.workMode],
            EMPLOYMENT_TYPES[job.employmentType],
            LEVELS[job.level],
            salaryText(job),
            open ? `Apply by ${formatDay(new Date(job.deadline), "en")}` : "Closed",
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <div className="flex flex-wrap gap-2">
          {manager ? (
            <>
              <Button size="sm" variant="outline" onClick={() => setEditing(!editing)}>
                {editing ? "Cancel edit" : "Edit job"}
              </Button>
              {job.status === "OPEN" ? (
                <ConfirmButton onConfirm={() => run(setJobStatus(job.id, "CLOSED"))}>
                  Close job
                </ConfirmButton>
              ) : (
                <Button size="sm" onClick={() => run(setJobStatus(job.id, "OPEN"))}>
                  Reopen
                </Button>
              )}
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => run(toggleSaved(job.id))}>
              {saved ? "Remove from saved" : "Save job"}
            </Button>
          )}
        </div>
      </section>

      {editing && manager ? (
        <JobForm
          companyId={job.companyId}
          job={job}
          onSave={(next) => {
            run(saveJob(next));
            setEditing(false);
          }}
        />
      ) : (
        <section className={`${card} space-y-3`}>
          <h2 className="text-lg font-medium">Description</h2>
          <p className="whitespace-pre-wrap">{job.description}</p>
          {job.skills && <p className={muted}>Skills: {job.skills}</p>}
        </section>
      )}

      {manager && <Applicants {...session} job={job} />}
      {!manager && application && (
        <p className={card}>You applied. Status: {STATUS_LABELS[application.status]}</p>
      )}
      {!manager && !application && open && (
        <form
          className={`${card} space-y-3`}
          onSubmit={(e) => {
            e.preventDefault();
            if (me.cv) run(apply(job.id, letter, me.cv));
          }}
        >
          <h2 className="text-lg font-medium">Apply</h2>
          {me.cv ? (
            <>
              <p className={muted}>Your CV: {me.cv.name}</p>
              <Textarea
                aria-label="Cover letter (optional)"
                placeholder="Cover letter (optional)"
                maxLength={3000}
                value={letter}
                onChange={(e) => setLetter(e.target.value)}
              />
              <Button type="submit">Send application</Button>
            </>
          ) : (
            <p className={muted}>
              You need a CV to apply.{" "}
              <Link href="/profile/edit" className="underline">
                Add your CV
              </Link>
            </p>
          )}
        </form>
      )}
    </div>
  );
}

function SavedJobs({ s, me }: Session) {
  const ids = new Set(s.savedJobs.filter((x) => x.userId === me.id).map((x) => x.jobId));
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Title>Saved jobs</Title>
      <JobCards s={s} jobs={s.jobs.filter((j) => ids.has(j.id))} empty="No saved jobs." />
    </div>
  );
}

function Applications({ s, me }: Session) {
  const mine = s.applications.filter((a) => a.userId === me.id);
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Title>My applications</Title>
      {mine.length === 0 && <Empty>You have not applied to any jobs.</Empty>}
      {mine.map((a) => {
        const job = s.jobs.find((j) => j.id === a.jobId)!;
        return (
          <Link key={a.id} href={`/jobs/${job.id}`} className={`${card} block hover:bg-muted`}>
            <span className="block font-medium">{job.title}</span>
            <span className={muted}>
              Applied {formatDay(new Date(a.createdAt), "en")} · {STATUS_LABELS[a.status]}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

export const JobsScreen = () => <SignedIn>{(x) => <JobList {...x} />}</SignedIn>;
export const JobScreen = () => <SignedIn>{(x) => <JobDetail {...x} />}</SignedIn>;
export const NewJobScreen = () => <SignedIn>{(x) => <NewJob {...x} />}</SignedIn>;
export const SavedJobsScreen = () => <SignedIn>{(x) => <SavedJobs {...x} />}</SignedIn>;
export const ApplicationsScreen = () => <SignedIn>{(x) => <Applications {...x} />}</SignedIn>;
