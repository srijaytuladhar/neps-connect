"use server";

import { revalidatePath } from "next/cache";
import { ActionFailure, enforceRateLimit, userAction } from "@/lib/action";
import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/slug";
import { getMembershipRole } from "../company/queries";
import { canEditCompany } from "../company/rules";
import { deadlineFromDate, RESERVED_JOB_SLUGS } from "./rules";
import {
  createJobSchema,
  jobTargetSchema,
  parseSkills,
  reopenJobSchema,
  updateJobSchema,
} from "./schema";

const refresh = () => revalidatePath("/", "layout");

async function assertMember(companyId: string, userId: string) {
  if (!canEditCompany(await getMembershipRole(companyId, userId))) {
    throw new ActionFailure("forbidden");
  }
}

/** The job, only for someone who runs its company. */
async function managedJob(jobId: string, userId: string) {
  const job = await db().job.findUnique({
    where: { id: jobId },
    select: { id: true, companyId: true },
  });
  if (!job) throw new ActionFailure("not_found");
  await assertMember(job.companyId, userId);
  return job;
}

function futureDeadline(date: string) {
  const deadline = deadlineFromDate(date);
  if (deadline.getTime() <= Date.now()) {
    throw new ActionFailure("validation", { deadline: "in_past" });
  }
  return deadline;
}

async function assertDistrict(districtId: string | null) {
  if (!districtId) return;
  const found = await db().district.findUnique({ where: { id: districtId }, select: { id: true } });
  if (!found) throw new ActionFailure("validation", { districtId: "invalid" });
}

async function skillIds(names: string[]) {
  const ids = new Set<string>();
  for (const name of names) {
    const existing = await db().skill.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      select: { id: true },
    });
    const skill =
      existing ??
      (await db().skill.upsert({
        where: { name },
        create: { name },
        update: {},
        select: { id: true },
      }));
    ids.add(skill.id);
  }
  return [...ids];
}

export async function createJob(input: unknown) {
  return userAction(
    createJobSchema,
    input,
    async ({ companyId, skills, deadline, ...data }, user) => {
      await assertMember(companyId, user.id);
      await enforceRateLimit("job-create", user.id, 30, 24 * 60 * 60);
      await assertDistrict(data.districtId);
      const names = parseSkills(skills);
      const ids = await skillIds(names);
      const slug = await uniqueSlug(data.title, {
        fallback: "job",
        maxLength: 180,
        reserved: RESERVED_JOB_SLUGS,
        isTaken: async (candidate) =>
          (await db().job.findUnique({ where: { slug: candidate }, select: { id: true } })) !==
          null,
      });

      await db().job.create({
        data: {
          ...data,
          companyId,
          createdById: user.id,
          slug,
          deadline: futureDeadline(deadline),
          skillsText: names.join(", ") || null,
          skills: { create: ids.map((skillId) => ({ skillId })) },
        },
      });
      refresh();
      return { slug };
    },
    { verified: true },
  );
}

export async function updateJob(input: unknown) {
  return userAction(
    updateJobSchema,
    input,
    async ({ jobId, skills, deadline, ...data }, user) => {
      await managedJob(jobId, user.id);
      await enforceRateLimit("job-update", user.id, 60, 60 * 60);
      await assertDistrict(data.districtId);
      const names = parseSkills(skills);
      const ids = await skillIds(names);
      const { slug } = await db().job.update({
        where: { id: jobId },
        data: {
          ...data,
          deadline: futureDeadline(deadline),
          skillsText: names.join(", ") || null,
          skills: { deleteMany: {}, create: ids.map((skillId) => ({ skillId })) },
        },
        select: { slug: true },
      });
      refresh();
      return { slug };
    },
    { verified: true },
  );
}

export async function closeJob(input: unknown) {
  return userAction(jobTargetSchema, input, async ({ jobId }, user) => {
    await managedJob(jobId, user.id);
    await db().job.update({
      where: { id: jobId },
      data: { status: "CLOSED", closedAt: new Date() },
    });
    refresh();
    return undefined;
  });
}

export async function reopenJob(input: unknown) {
  return userAction(
    reopenJobSchema,
    input,
    async ({ jobId, deadline }, user) => {
      await managedJob(jobId, user.id);
      await db().job.update({
        where: { id: jobId },
        data: { status: "OPEN", closedAt: null, deadline: futureDeadline(deadline) },
      });
      refresh();
      return undefined;
    },
    { verified: true },
  );
}

export async function saveJob(input: unknown) {
  return userAction(jobTargetSchema, input, async ({ jobId }, user) => {
    await enforceRateLimit("job-save", user.id, 200, 60 * 60);
    const job = await db().job.findUnique({ where: { id: jobId }, select: { id: true } });
    if (!job) throw new ActionFailure("not_found");
    await db().savedJob.upsert({
      where: { userId_jobId: { userId: user.id, jobId } },
      create: { userId: user.id, jobId },
      update: {},
    });
    refresh();
    return undefined;
  });
}

export async function unsaveJob(input: unknown) {
  return userAction(jobTargetSchema, input, async ({ jobId }, user) => {
    await db().savedJob.deleteMany({ where: { userId: user.id, jobId } });
    refresh();
    return undefined;
  });
}
