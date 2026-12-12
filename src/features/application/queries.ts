import "server-only";
import { db } from "@/lib/db";

export function getMyApplications(userId: string) {
  return db().application.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      status: true,
      createdAt: true,
      job: { select: { title: true, slug: true, company: { select: { name: true } } } },
    },
  });
}

/** Callers check that the viewer runs the job's company. */
export function getApplicants(jobId: string) {
  return db().application.findMany({
    where: { jobId, user: { deletedAt: null, suspendedAt: null } },
    orderBy: { createdAt: "asc" },
    take: 200,
    select: {
      id: true,
      status: true,
      createdAt: true,
      coverLetter: true,
      cv: { select: { id: true, fileName: true } },
      user: { select: { name: true, username: true, headline: true } },
    },
  });
}
