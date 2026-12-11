import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";

export const getCompanyBySlug = cache((slug: string) =>
  db().company.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      about: true,
      industry: true,
      size: true,
      website: true,
      logoKey: true,
      districtId: true,
      municipality: true,
      verifiedAt: true,
      district: { select: { nameEn: true, province: { select: { nameEn: true } } } },
    },
  }),
);

export async function getMembershipRole(companyId: string, userId: string) {
  const member = await db().companyMember.findUnique({
    where: { companyId_userId: { companyId, userId } },
    select: { role: true },
  });
  return member?.role ?? null;
}

export function getMembers(companyId: string) {
  return db().companyMember.findMany({
    where: { companyId, user: { deletedAt: null } },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    select: { role: true, user: { select: { id: true, name: true, username: true } } },
  });
}

export function getMyCompanies(userId: string) {
  return db().companyMember.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    take: 10,
    select: { company: { select: { name: true, slug: true } } },
  });
}
