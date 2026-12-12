/** A job takes applications while it is open and its deadline is ahead, cron or no cron. */
export const acceptsApplications = (
  job: { status: "OPEN" | "CLOSED"; deadline: Date },
  now: Date = new Date(),
) => job.status === "OPEN" && job.deadline.getTime() > now.getTime();

/** The deadline day runs to midnight in Nepal (UTC+05:45). */
export const deadlineFromDate = (date: string) => new Date(`${date}T23:59:59+05:45`);

/** "2026-03-01", the Nepal calendar day of a moment, for a date input. */
export const toDateValue = (moment: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kathmandu" }).format(moment);

/** Slugs that are routes of their own under /jobs. */
export const RESERVED_JOB_SLUGS: ReadonlySet<string> = new Set(["saved"]);
