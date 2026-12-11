import { z } from "zod";

// Messages are keys under "Errors.fields". These schemas run in the browser and
// again on the server, so every transform must be safe to apply twice.

export const requiredText = (max: number) =>
  z.string("required").trim().min(1, "required").max(max, "too_long");

/** Empty input becomes null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, "too_long")
    .nullish()
    .transform((value) => value || null);

export const id = z.string().min(1, "required").max(40, "invalid");
