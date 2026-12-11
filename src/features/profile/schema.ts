import { z } from "zod";
import { RESERVED_USERNAMES } from "@/lib/auth/reserved";
import { currentMonth } from "@/lib/format/date";
import { normalizeNepaliMobile } from "@/lib/format/phone";
import { id, optionalText, requiredText } from "@/lib/validation";

export const phone = optionalText(20).transform((value, context) => {
  if (!value) return null;
  const normalized = normalizeNepaliMobile(value);
  if (!normalized) context.addIssue({ code: "custom", message: "invalid_phone" });
  return normalized;
});

export const profileSchema = z.object({
  name: requiredText(100),
  headline: optionalText(160),
  about: optionalText(2600),
  phone,
  districtId: optionalText(40),
  municipality: optionalText(100),
});

export const usernameSchema = z.object({
  username: z
    .string("required")
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/, "invalid_username")
    .refine((value) => !RESERVED_USERNAMES.has(value), "username_taken"),
});

const month = z.string("required").regex(/^(19|20)\d{2}-(0[1-9]|1[0-2])$/, "invalid_month");

export const experienceSchema = z
  .object({
    id: id.optional(),
    title: requiredText(120),
    companyName: requiredText(120),
    employmentType: z
      .enum(["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP", ""])
      .nullish()
      .transform((value) => value || null),
    startMonth: month,
    // Empty means "I work here now".
    endMonth: z
      .union([month, z.literal("")])
      .nullish()
      .transform((value) => value || null),
    description: optionalText(2000),
  })
  .superRefine((value, context) => {
    const issue = (path: string, message: string) =>
      context.addIssue({ code: "custom", path: [path], message });
    if (value.startMonth > currentMonth()) issue("startMonth", "in_future");
    if (value.endMonth && value.endMonth < value.startMonth) issue("endMonth", "ends_before_start");
  });

const year = z
  .union([z.string(), z.number()])
  .nullish()
  .transform((value, context) => {
    if (value === "" || value === null || value === undefined) return null;
    const number = Number(value);
    if (!Number.isInteger(number) || number < 1950 || number > 2100) {
      context.addIssue({ code: "custom", message: "invalid_year" });
    }
    return number;
  });

export const educationSchema = z
  .object({
    id: id.optional(),
    school: requiredText(150),
    degree: optionalText(100),
    field: optionalText(100),
    startYear: year,
    endYear: year,
  })
  .superRefine((value, context) => {
    if (value.startYear && value.endYear && value.endYear < value.startYear) {
      context.addIssue({ code: "custom", path: ["endYear"], message: "ends_before_start" });
    }
  });

export const skillsSchema = z.object({
  skills: z
    .array(requiredText(60))
    .max(50, "too_many")
    // Drop repeats that differ only in case or spacing.
    .transform((list) => [
      ...new Map(
        list.map((name) => {
          const clean = name.replace(/\s+/g, " ");
          return [clean.toLowerCase(), clean];
        }),
      ).values(),
    ]),
});

export const idSchema = z.object({ id });
export const deleteAccountSchema = z.object({ confirm: requiredText(30) });
