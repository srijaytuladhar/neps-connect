/**
 * Nepali mobile numbers start with 98 or 97 and have 10 digits.
 * Returns "+97798XXXXXXXX", or null if the input is not such a number.
 */
export function normalizeNepaliMobile(input: string): string | null {
  const compact = input.replace(/[\s\-()]/g, "");
  const match = /^(?:\+?977)?(9[78]\d{8})$/.exec(compact);
  return match ? `+977${match[1]}` : null;
}
