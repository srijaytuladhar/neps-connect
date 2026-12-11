export type CompanyRole = "OWNER" | "ADMIN";

/** Any member may edit the page. */
export const canEditCompany = (role: CompanyRole | null | undefined) => Boolean(role);

/** Only owners decide who else can. */
export const canManageAdmins = (role: CompanyRole | null | undefined) => role === "OWNER";

/** A page must always keep at least one owner. */
export function canRemoveMember(
  actor: CompanyRole | null | undefined,
  target: CompanyRole,
  ownerCount: number,
) {
  return canManageAdmins(actor) && (target !== "OWNER" || ownerCount > 1);
}

/** Slugs that are routes of their own under /company. */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set(["new"]);
