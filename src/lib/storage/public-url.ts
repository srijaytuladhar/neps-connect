/** URL of an object in the public bucket, or null if there is none. */
export function publicUrl(key: string | null | undefined) {
  const base = process.env.NEXT_PUBLIC_STORAGE_PUBLIC_URL;
  return key && base ? `${base.replace(/\/$/, "")}/${key}` : null;
}
