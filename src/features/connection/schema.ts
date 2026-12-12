import { z } from "zod";
import { id } from "@/lib/validation";

export const userTargetSchema = z.object({ userId: id });
export const connectionSchema = z.object({ connectionId: id });
export const companyTargetSchema = z.object({ companyId: id });
