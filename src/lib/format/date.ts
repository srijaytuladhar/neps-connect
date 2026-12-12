export const TIME_ZONE = "Asia/Kathmandu";

/**
 * Month and year of a calendar date (no time of day). Formatted in UTC because
 * date columns come back as UTC midnight and must not shift to another day.
 * Phase 8 adds the Bikram Sambat option here.
 */
export function formatMonthYear(date: Date, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** "2024-03" for a month input. */
export const toMonthValue = (date: Date | null) => (date ? date.toISOString().slice(0, 7) : "");

export const fromMonthValue = (value: string) => new Date(`${value}-01T00:00:00Z`);

/** The current month in Nepal, as "YYYY-MM". */
export function currentMonth(now: Date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    timeZone: TIME_ZONE,
  })
    .format(now)
    .slice(0, 7);
}

/** A moment shown as a calendar day in Nepal. */
export function formatDay(date: Date, locale: string) {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: TIME_ZONE }).format(date);
}
