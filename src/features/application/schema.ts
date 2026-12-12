import { z } from "zod";
import { id, optionalText } from "@/lib/validation";

export const applySchema = z.object({ jobId: id, coverLetter: optionalText(3000) });
export const changeStatusSchema = z.object({
  applicationId: id,
  status: z.enum(["SHORTLISTED", "INTERVIEW", "OFFERED", "REJECTED"]),
});
