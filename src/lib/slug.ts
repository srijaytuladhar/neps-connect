/** Lowercase ASCII words joined by hyphens. Empty for text with no Latin letters or digits. */
export function slugify(text: string, maxLength = 30): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/, "");
}

const suffix = () => Math.random().toString(36).slice(2, 6).padEnd(4, "0");

/**
 * First free slug: the base itself, then the base with a random suffix.
 * The unique index in the database is still the final guard.
 */
export async function uniqueSlug(
  text: string,
  options: {
    fallback: string;
    maxLength: number;
    isTaken: (slug: string) => Promise<boolean>;
    reserved?: ReadonlySet<string>;
  },
): Promise<string> {
  const { fallback, maxLength, isTaken, reserved } = options;
  const slug = slugify(text, maxLength - 5);
  const base = slug.length >= 3 ? slug : fallback;

  let candidate = base;
  for (let attempt = 0; attempt < 10; attempt++) {
    if (!reserved?.has(candidate) && !(await isTaken(candidate))) return candidate;
    candidate = `${base}-${suffix()}`;
  }
  throw new Error("Could not find a free slug");
}
