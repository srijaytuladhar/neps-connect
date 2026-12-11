import { z } from "zod";
import { id, optionalText, requiredText } from "@/lib/validation";

export const COMPANY_SIZES = [
  "S1_10",
  "S11_50",
  "S51_200",
  "S201_500",
  "S501_1000",
  "S1000_PLUS",
] as const;

/** http(s) only, so a "javascript:" link can never be rendered. "example.com" gets https://. */
const website = optionalText(255).transform((value, context) => {
  if (!value) return null;
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(candidate);
    if (["http:", "https:"].includes(url.protocol) && url.hostname.includes(".")) {
      return candidate;
    }
  } catch {
    // falls through to the issue below
  }
  context.addIssue({ code: "custom", message: "invalid_url" });
  return null;
});

const companyFields = {
  name: requiredText(120),
  industry: optionalText(80),
  size: z
    .enum([...COMPANY_SIZES, ""])
    .nullish()
    .transform((value) => value || null),
  website,
  about: optionalText(2600),
  districtId: optionalText(40),
  municipality: optionalText(100),
};

export const createCompanySchema = z.object(companyFields);
export const updateCompanySchema = z.object({ companyId: id, ...companyFields });

export const addAdminSchema = z.object({
  companyId: id,
  username: requiredText(30).transform((value) => value.toLowerCase().replace(/^@/, "")),
});

export const removeAdminSchema = z.object({ companyId: id, userId: id });
