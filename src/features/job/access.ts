import "server-only";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getCompanyBySlug, getMembershipRole } from "../company/queries";
import { canEditCompany } from "../company/rules";

/** The company, for its admins only. Everyone else gets "not found". */
export async function requireCompanyAdmin(slug: string, path: string) {
  const user = await requireUser(path);
  const company = await getCompanyBySlug(slug);
  if (!company || !canEditCompany(await getMembershipRole(company.id, user.id))) notFound();
  return { user, company };
}
