// Pure upload rules, used by the browser, the signing route and the finaliser.

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const MB = 1024 * 1024;

export const UPLOAD_RULES = {
  AVATAR: { maxBytes: 5 * MB, types: IMAGE_TYPES },
  COVER: { maxBytes: 5 * MB, types: IMAGE_TYPES },
  COMPANY_LOGO: { maxBytes: 5 * MB, types: IMAGE_TYPES },
  CV: { maxBytes: 5 * MB, types: ["application/pdf"] },
} as const;

export type UploadKind = keyof typeof UPLOAD_RULES;

export function isAllowedUpload(kind: UploadKind, contentType: string, size: number) {
  const rule = UPLOAD_RULES[kind];
  return (
    (rule.types as readonly string[]).includes(contentType) &&
    Number.isInteger(size) &&
    size > 0 &&
    size <= rule.maxBytes
  );
}

/** The real type, from the first bytes. The declared type and file name are not trusted. */
export function sniffContentType(bytes: Uint8Array): string | null {
  const starts = (signature: number[], offset = 0) =>
    signature.every((byte, i) => bytes[offset + i] === byte);

  if (starts([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  // "RIFF" .... "WEBP"
  if (starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  // "%PDF-"
  if (starts([0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf";
  return null;
}

/** A file name that is safe to store and to send in a Content-Disposition header. */
export function safeFileName(name: string, fallback = "file.pdf") {
  const cleaned = name
    .split(/[/\\]/)
    .pop()!
    .replace(/[\u0000-\u001f\u007f"';%]/g, "")
    .trim()
    .slice(-150);
  return cleaned.replace(/^\.+/, "") || fallback;
}
