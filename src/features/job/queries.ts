import "server-only";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import type { JobSearch } from "./schema";

export const PAGE_SIZE = 20;

const card = {
  id: true,
  title: true,
  slug: true,
  employmentType: true,
  workMode: true,
  experienceLevel: true,
  municipality: true,
  salaryMin: true,
  salaryMax: true,
  salaryHidden: true,
  deadline: true,
  status: true,
  company: { select: { name: true, slug: true, logoKey: true } },
  district: { select: { nameEn: true } },
} satisfies Prisma.JobSelect;

export type JobCard = Prisma.JobGetPayload<{ select: typeof card }>;

/** Hidden salaries never leave the server. */
const hideSalary = <
  T extends { salaryHidden: boolean; salaryMin: number | null; salaryMax: number | null },
>(
  job: T,
): T => (job.salaryHidden ? { ...job, salaryMin: null, salaryMax: null } : job);

const open = (): Prisma.JobWhereInput => ({ status: "OPEN", deadline: { gt: new Date() } });

/** Full-text in English and unstemmed, plus a partial match on the title. */
async function matchingIds(q: string) {
  const like = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  const rows = await db().$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Job"
    WHERE "status" = 'OPEN' AND (
      "searchVector" @@ websearch_to_tsquery('english', ${q})
      OR "searchVector" @@ websearch_to_tsquery('simple', ${q})
      OR "title" ILIKE ${like}
    )
    LIMIT 500`;
  return rows.map((row) => row.id);
}

export async function searchJobs(search: JobSearch) {
  const and: Prisma.JobWhereInput[] = [open()];
  if (search.q) and.push({ id: { in: await matchingIds(search.q) } });
  if (search.district) and.push({ districtId: search.district });
  if (search.type) and.push({ employmentType: search.type });
  if (search.mode) and.push({ workMode: search.mode });
  if (search.level) and.push({ experienceLevel: search.level });
  if (search.minSalary) {
    // A hidden salary must not be discoverable by filtering.
    and.push({
      salaryHidden: false,
      OR: [
        { salaryMax: { gte: search.minSalary } },
        { salaryMax: null, salaryMin: { gte: search.minSalary } },
      ],
    });
  }

  const rows = await db().job.findMany({
    where: { AND: and },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (search.page - 1) * PAGE_SIZE,
    take: PAGE_SIZE + 1,
    select: card,
  });
  return { jobs: rows.slice(0, PAGE_SIZE).map(hideSalary), hasMore: rows.length > PAGE_SIZE };
}

export const getJobBySlug = cache(async (slug: string) => {
  const job = await db().job.findUnique({
    where: { slug },
    select: {
      ...card,
      companyId: true,
      description: true,
      skills: { select: { skill: { select: { name: true } } } },
    },
  });
  return job && hideSalary(job);
});

export async function getOpenCompanyJobs(companyId: string) {
  const jobs = await db().job.findMany({
    where: { ...open(), companyId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: card,
  });
  return jobs.map(hideSalary);
}

/** For the company's own list: every job, with how many people applied. */
export function getManagedJobs(companyId: string) {
  return db().job.findMany({
    where: { companyId },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      deadline: true,
      _count: { select: { applications: true } },
    },
  });
}

/** Everything the edit form needs, including a hidden salary. Callers check membership. */
export function getJobForEdit(jobId: string, companyId: string) {
  return db().job.findFirst({ where: { id: jobId, companyId } });
}

export async function getSavedJobs(userId: string) {
  const rows = await db().savedJob.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { job: { select: card } },
  });
  return rows.map((row) => hideSalary(row.job));
}

export async function getViewerJobState(userId: string, jobId: string) {
  const [saved, application, user] = await Promise.all([
    db().savedJob.findUnique({
      where: { userId_jobId: { userId, jobId } },
      select: { id: true },
    }),
    db().application.findUnique({
      where: { jobId_userId: { jobId, userId } },
      select: { status: true },
    }),
    db().user.findUniqueOrThrow({
      where: { id: userId },
      select: { currentCv: { select: { fileName: true } } },
    }),
  ]);
  return {
    saved: saved !== null,
    applicationStatus: application?.status ?? null,
    cvName: user.currentCv?.fileName ?? null,
  };
}
