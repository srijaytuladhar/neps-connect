/** Accepts only paths on this site, so `?next=` cannot redirect elsewhere. */
export function safeNextPath(value: unknown, fallback = "/profile/edit"): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  // "//host" and "/\host" are treated by browsers as another origin.
  if (value.startsWith("//") || value.includes("\\") || /[\u0000-\u001f]/.test(value)) {
    return fallback;
  }
  return value;
}
