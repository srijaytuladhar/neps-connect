export const PIPELINE = ["APPLIED", "SHORTLISTED", "INTERVIEW", "OFFERED"] as const;
export type ApplicationStatus = (typeof PIPELINE)[number] | "REJECTED";

/** One step forward, or rejection from any stage that is not final. Never backwards. */
export function nextStatuses(from: ApplicationStatus): ApplicationStatus[] {
  if (from === "OFFERED" || from === "REJECTED") return [];
  const next = PIPELINE[PIPELINE.indexOf(from) + 1];
  return next ? [next, "REJECTED"] : ["REJECTED"];
}
