"use server";

import { revalidatePath } from "next/cache";
import { ActionFailure, enforceRateLimit, userAction } from "@/lib/action";
import { db } from "@/lib/db";
import { getMembershipRole } from "../company/queries";
import { canEditCompany } from "../company/rules";
import { acceptsApplications } from "../job/rules";
import { nextStatuses } from "./rules";
import { applySchema, changeStatusSchema } from "./schema";

const refresh = () => revalidatePath("/", "layout");

export async function applyToJob(input: unknown) {
  return userAction(
    applySchema,
    input,
    async ({ jobId, coverLetter }, user) => {
      await enforceRateLimit("apply", user.id, 30, 24 * 60 * 60);
      const job = await db().job.findUnique({
        where: { id: jobId },
        select: { companyId: true, status: true, deadline: true },
      });
      if (!job) throw new ActionFailure("not_found");
      if (!acceptsApplications(job)) throw new ActionFailure("conflict");
      // Nobody applies to their own company.
      if (await getMembershipRole(job.companyId, user.id)) throw new ActionFailure("forbidden");

      const { currentCvId } = await db().user.findUniqueOrThrow({
        where: { id: user.id },
        select: { currentCvId: true },
      });
      if (!currentCvId) throw new ActionFailure("conflict");

      const { count } = await db().application.createMany({
        data: [{ jobId, userId: user.id, cvId: currentCvId, coverLetter }],
        skipDuplicates: true,
      });
      if (count === 0) throw new ActionFailure("conflict");
      refresh();
      return undefined;
    },
    { verified: true },
  );
}

export async function changeApplicationStatus(input: unknown) {
  return userAction(changeStatusSchema, input, async ({ applicationId, status }, user) => {
    const application = await db().application.findUnique({
      where: { id: applicationId },
      select: { status: true, job: { select: { companyId: true } } },
    });
    // The same answer for "not yours" and "does not exist".
    if (
      !application ||
      !canEditCompany(await getMembershipRole(application.job.companyId, user.id))
    ) {
      throw new ActionFailure("not_found");
    }
    if (!nextStatuses(application.status).includes(status)) throw new ActionFailure("conflict");

    // Only from the status just read, so two admins cannot move it twice.
    const { count } = await db().application.updateMany({
      where: { id: applicationId, status: application.status },
      data: { status, statusChangedAt: new Date() },
    });
    if (count === 0) throw new ActionFailure("conflict");
    refresh();
    return undefined;
  });
}
