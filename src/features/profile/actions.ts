"use server";

import { revalidatePath } from "next/cache";
import { ActionFailure, enforceRateLimit, userAction } from "@/lib/action";
import { signOut } from "@/lib/auth";
import { db } from "@/lib/db";
import { fromMonthValue } from "@/lib/format/date";
import {
  deleteAccountSchema,
  educationSchema,
  experienceSchema,
  idSchema,
  profileSchema,
  skillsSchema,
  usernameSchema,
} from "./schema";

const MAX_ENTRIES = 30;
const refresh = () => revalidatePath("/", "layout");

async function assertDistrict(districtId: string | null) {
  if (!districtId) return;
  const district = await db().district.findUnique({
    where: { id: districtId },
    select: { id: true },
  });
  if (!district) throw new ActionFailure("validation", { districtId: "invalid" });
}

export async function updateProfile(input: unknown) {
  return userAction(profileSchema, input, async (data, user) => {
    await assertDistrict(data.districtId);
    await db().user.update({ where: { id: user.id }, data });
    refresh();
    return undefined;
  });
}

export async function updateUsername(input: unknown) {
  return userAction(usernameSchema, input, async ({ username }, user) => {
    if (username === user.username) return { username };
    await enforceRateLimit("username", user.id, 5, 24 * 60 * 60);

    try {
      await db().user.update({ where: { id: user.id }, data: { username } });
    } catch (error) {
      // The unique index decides, so two people cannot claim a name at once.
      if ((error as { code?: string }).code === "P2002") {
        throw new ActionFailure("conflict", { username: "username_taken" });
      }
      throw error;
    }
    refresh();
    return { username };
  });
}

// Rows are always addressed by (id, userId), so one user cannot touch another's.

export async function saveExperience(input: unknown) {
  return userAction(experienceSchema, input, async (data, user) => {
    const { id, startMonth, endMonth, ...rest } = data;
    const values = {
      ...rest,
      startDate: fromMonthValue(startMonth),
      endDate: endMonth ? fromMonthValue(endMonth) : null,
    };

    if (id) {
      const { count } = await db().experience.updateMany({
        where: { id, userId: user.id },
        data: values,
      });
      if (count === 0) throw new ActionFailure("not_found");
    } else {
      if ((await db().experience.count({ where: { userId: user.id } })) >= MAX_ENTRIES) {
        throw new ActionFailure("conflict");
      }
      await db().experience.create({ data: { ...values, userId: user.id } });
    }
    refresh();
    return undefined;
  });
}

export async function deleteExperience(input: unknown) {
  return userAction(idSchema, input, async ({ id }, user) => {
    const { count } = await db().experience.deleteMany({ where: { id, userId: user.id } });
    if (count === 0) throw new ActionFailure("not_found");
    refresh();
    return undefined;
  });
}

export async function saveEducation(input: unknown) {
  return userAction(educationSchema, input, async ({ id, ...values }, user) => {
    if (id) {
      const { count } = await db().education.updateMany({
        where: { id, userId: user.id },
        data: values,
      });
      if (count === 0) throw new ActionFailure("not_found");
    } else {
      if ((await db().education.count({ where: { userId: user.id } })) >= MAX_ENTRIES) {
        throw new ActionFailure("conflict");
      }
      await db().education.create({ data: { ...values, userId: user.id } });
    }
    refresh();
    return undefined;
  });
}

export async function deleteEducation(input: unknown) {
  return userAction(idSchema, input, async ({ id }, user) => {
    const { count } = await db().education.deleteMany({ where: { id, userId: user.id } });
    if (count === 0) throw new ActionFailure("not_found");
    refresh();
    return undefined;
  });
}

export async function setSkills(input: unknown) {
  return userAction(skillsSchema, input, async ({ skills }, user) => {
    await enforceRateLimit("skills", user.id, 60, 60 * 60);

    const ids: string[] = [];
    for (const name of skills) {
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
      ids.push(skill.id);
    }

    await db().$transaction([
      db().userSkill.deleteMany({ where: { userId: user.id, skillId: { notIn: ids } } }),
      db().userSkill.createMany({
        data: ids.map((skillId) => ({ userId: user.id, skillId })),
        skipDuplicates: true,
      }),
    ]);
    refresh();
    return undefined;
  });
}

/** Soft delete: the row stays, but the person can no longer sign in or be seen. */
export async function deleteAccount(input: unknown) {
  const result = await userAction(deleteAccountSchema, input, async ({ confirm }, user) => {
    if (confirm.toLowerCase() !== user.username) {
      throw new ActionFailure("validation", { confirm: "does_not_match" });
    }
    await db().$transaction([
      db().user.update({ where: { id: user.id }, data: { deletedAt: new Date() } }),
      db().session.deleteMany({ where: { userId: user.id } }),
    ]);
    return undefined;
  });

  if (result.ok) await signOut({ redirectTo: "/" });
  return result;
}
