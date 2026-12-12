import { z } from "zod";
import { id, optionalText, requiredText } from "@/lib/validation";

export const EMPLOYMENT_TYPES = ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP"] as const;
export const WORK_MODES = ["ONSITE", "REMOTE", "HYBRID"] as const;
export const EXPERIENCE_LEVELS = ["ENTRY", "MID", "SENIOR", "LEAD"] as const;

/** Empty becomes null. Accepts "50,000" as people type it. Applying it twice is harmless. */
const salary = z
  .union([z.string(), z.number()])
  .nullish()
  .transform((value, context) => {
    const text = String(value ?? "").replace(/[,\s]/g, "");
    if (!text) return null;
    const amount = Number(text);
    if (Number.isInteger(amount) && amount >= 0 && amount <= 100_000_000) return amount;
    context.addIssue({ code: "custom", message: "invalid" });
    return null;
  });

const jobFields = z.object({
  title: requiredText(150),
  description: requiredText(10000),
  skills: optionalText(1000),
  employmentType: z.enum(EMPLOYMENT_TYPES, "required"),
  workMode: z.enum(WORK_MODES, "required"),
  experienceLevel: z.enum(EXPERIENCE_LEVELS, "required"),
  districtId: optionalText(40),
  municipality: optionalText(100),
  salaryMin: salary,
  salaryMax: salary,
  salaryHidden: z.boolean(),
  deadline: z.iso.date("required"),
});

const salaryOrder = (job: { salaryMin: number | null; salaryMax: number | null }) =>
  job.salaryMin === null || job.salaryMax === null || job.salaryMax >= job.salaryMin;
const salaryIssue = { path: ["salaryMax"], message: "salary_order" };

export const createJobSchema = jobFields.extend({ companyId: id }).refine(salaryOrder, salaryIssue);
export const updateJobSchema = jobFields.extend({ jobId: id }).refine(salaryOrder, salaryIssue);
export const jobTargetSchema = z.object({ jobId: id });
export const reopenJobSchema = z.object({ jobId: id, deadline: z.iso.date("required") });

/** "go, sql ,Go" becomes ["go", "sql"]. */
export function parseSkills(text: string | null) {
  const seen = new Map<string, string>();
  for (const part of (text ?? "").split(",")) {
    const name = part.trim().slice(0, 50);
    if (name && !seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), name);
  }
  return [...seen.values()].slice(0, 15);
}

/** Search parameters come from the address bar, so anything odd is simply ignored. */
export const jobSearchSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  district: z.string().max(40).catch(""),
  type: z.enum(EMPLOYMENT_TYPES).or(z.literal("")).catch(""),
  mode: z.enum(WORK_MODES).or(z.literal("")).catch(""),
  level: z.enum(EXPERIENCE_LEVELS).or(z.literal("")).catch(""),
  minSalary: z.coerce.number().int().min(0).max(100_000_000).catch(0),
  page: z.coerce.number().int().min(1).max(500).catch(1),
});

export type JobSearch = z.output<typeof jobSearchSchema>;
