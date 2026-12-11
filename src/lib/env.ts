import { z } from "zod";

// Server-only variables, validated when first used so that `next build`
// does not need secrets. Later phases add their own variables here.
const schemas = {
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  CRON_SECRET: z.string().min(16),
} as const;

export type EnvKey = keyof typeof schemas;

export function requireEnv<K extends EnvKey>(
  key: K,
  source: Record<string, string | undefined> = process.env,
): z.infer<(typeof schemas)[K]> {
  const result = schemas[key].safeParse(source[key]);
  if (!result.success) {
    // Never include the value: it may be a secret.
    throw new Error(`Environment variable ${key} is missing or invalid`);
  }
  return result.data as z.infer<(typeof schemas)[K]>;
}
