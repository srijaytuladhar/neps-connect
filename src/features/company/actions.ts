"use server";

import { revalidatePath } from "next/cache";
import { ActionFailure, enforceRateLimit, userAction } from "@/lib/action";
import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/slug";
import { getMembershipRole } from "./queries";
import { canEditCompany, canManageAdmins, canRemoveMember, RESERVED_SLUGS } from "./rules";
import {
  addAdminSchema,
  createCompanySchema,
  removeAdminSchema,
  updateCompanySchema,
} from "./schema";

const refresh = () => revalidatePath("/", "layout");

async function assertDistrict(districtId: string | null) {
  if (!districtId) return;
  const found = await db().district.findUnique({ where: { id: districtId }, select: { id: true } });
  if (!found) throw new ActionFailure("validation", { districtId: "invalid" });
}

export async function createCompany(input: unknown) {
  return userAction(
    createCompanySchema,
    input,
    async (data, user) => {
      await enforceRateLimit("company-create", user.id, 5, 24 * 60 * 60);
      await assertDistrict(data.districtId);

      const slug = await uniqueSlug(data.name, {
        fallback: "company",
        maxLength: 140,
        reserved: RESERVED_SLUGS,
        isTaken: async (candidate) =>
          (await db().company.findUnique({
            where: { slug: candidate },
            select: { id: true },
          })) !== null,
      });

      await db().company.create({
        data: { ...data, slug, members: { create: { userId: user.id, role: "OWNER" } } },
      });
      refresh();
      return { slug };
    },
    { verified: true },
  );
}

export async function updateCompany(input: unknown) {
  return userAction(updateCompanySchema, input, async ({ companyId, ...data }, user) => {
    if (!canEditCompany(await getMembershipRole(companyId, user.id))) {
      throw new ActionFailure("forbidden");
    }
    await assertDistrict(data.districtId);
    await db().company.update({ where: { id: companyId }, data });
    refresh();
    return undefined;
  });
}

export async function addCompanyAdmin(input: unknown) {
  return userAction(
    addAdminSchema,
    input,
    async ({ companyId, username }, user) => {
      if (!canManageAdmins(await getMembershipRole(companyId, user.id))) {
        throw new ActionFailure("forbidden");
      }
      await enforceRateLimit("company-admin", user.id, 30, 60 * 60);

      const target = await db().user.findFirst({
        where: { username, deletedAt: null, suspendedAt: null },
        select: { id: true },
      });
      if (!target) throw new ActionFailure("not_found", { username: "no_such_user" });

      // Adding someone who is already a member leaves their role alone.
      await db().companyMember.upsert({
        where: { companyId_userId: { companyId, userId: target.id } },
        create: { companyId, userId: target.id, role: "ADMIN" },
        update: {},
      });
      refresh();
      return undefined;
    },
    { verified: true },
  );
}

export async function removeCompanyAdmin(input: unknown) {
  return userAction(removeAdminSchema, input, async ({ companyId, userId }, user) => {
    const actorRole = await getMembershipRole(companyId, user.id);
    if (!canManageAdmins(actorRole)) throw new ActionFailure("forbidden");

    // Serializable, so two owners cannot remove each other at the same moment.
    await db().$transaction(
      async (tx) => {
        const target = await tx.companyMember.findUnique({
          where: { companyId_userId: { companyId, userId } },
          select: { id: true, role: true },
        });
        if (!target) throw new ActionFailure("not_found");
        const owners = await tx.companyMember.count({ where: { companyId, role: "OWNER" } });
        if (!canRemoveMember(actorRole, target.role, owners)) {
          throw new ActionFailure("conflict");
        }
        await tx.companyMember.delete({ where: { id: target.id } });
      },
      { isolationLevel: "Serializable" },
    );
    refresh();
    return undefined;
  });
}
