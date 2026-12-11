import "server-only";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

const district = {
  select: { nameEn: true, nameNe: true, province: { select: { nameEn: true, nameNe: true } } },
} satisfies Prisma.User$districtArgs;

const history = {
  experiences: { orderBy: [{ startDate: "desc" }, { id: "desc" }] },
  educations: { orderBy: [{ endYear: "desc" }, { startYear: "desc" }, { id: "desc" }] },
  skills: { orderBy: { createdAt: "asc" }, select: { skill: { select: { name: true } } } },
} satisfies Prisma.UserSelect;

/**
 * What anyone may see. Fields are listed one by one so that email, phone and
 * CV can never leak into a public page by accident.
 */
export const getPublicProfile = cache((username: string) =>
  db().user.findFirst({
    where: { username, deletedAt: null, suspendedAt: null },
    select: {
      id: true,
      name: true,
      username: true,
      headline: true,
      about: true,
      image: true,
      avatarKey: true,
      coverKey: true,
      municipality: true,
      district,
      ...history,
    },
  }),
);

export type PublicProfile = NonNullable<Awaited<ReturnType<typeof getPublicProfile>>>;

/** The signed-in user's own profile, including private fields. */
export function getOwnProfile(userId: string) {
  return db().user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      name: true,
      username: true,
      headline: true,
      about: true,
      phone: true,
      image: true,
      avatarKey: true,
      coverKey: true,
      districtId: true,
      municipality: true,
      currentCv: { select: { id: true, fileName: true, sizeBytes: true } },
      ...history,
    },
  });
}

export const getProvinces = cache(() =>
  db().province.findMany({
    orderBy: { code: "asc" },
    select: {
      id: true,
      nameEn: true,
      nameNe: true,
      districts: { orderBy: { nameEn: "asc" }, select: { id: true, nameEn: true, nameNe: true } },
    },
  }),
);

export type Province = Awaited<ReturnType<typeof getProvinces>>[number];
