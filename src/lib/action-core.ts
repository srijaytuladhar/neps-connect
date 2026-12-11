import type { z } from "zod";

export type ErrorCode =
  | "validation"
  | "unauthenticated"
  | "unverified"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "rate_limited"
  | "invalid_credentials"
  | "suspended"
  | "invalid_token"
  | "invalid_file"
  | "unavailable"
  | "unknown";

export interface ActionError {
  code: ErrorCode;
  /** Field name to message key (see "Errors.fields" in messages). */
  fields?: Record<string, string>;
}

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: ActionError };

/** Throw inside a handler to return a typed error to the client. */
export class ActionFailure extends Error {
  constructor(
    readonly code: ErrorCode,
    readonly fields?: Record<string, string>,
  ) {
    super(code);
  }
}

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message;
  return fields;
}

export interface Actor {
  id: string;
  emailVerified: Date | null;
}

/** The checks every signed-in action goes through. */
export function assertActor<A extends Actor>(actor: A | null, options: { verified?: boolean }): A {
  if (!actor) throw new ActionFailure("unauthenticated");
  if (options.verified && !actor.emailVerified) throw new ActionFailure("unverified");
  return actor;
}

export async function runAction<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  handler: (data: z.output<S>) => Promise<T>,
  /** Lets framework control-flow errors (redirect, notFound) pass through. */
  rethrow: (error: unknown) => void = () => {},
): Promise<ActionResult<T>> {
  try {
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: { code: "validation", fields: fieldErrors(parsed.error) } };
    }
    return { ok: true, data: await handler(parsed.data) };
  } catch (error) {
    rethrow(error);
    if (error instanceof ActionFailure) {
      return { ok: false, error: { code: error.code, fields: error.fields } };
    }
    // Name only: messages can contain personal data or connection details.
    console.error("action failed:", error instanceof Error ? error.name : "unknown");
    return { ok: false, error: { code: "unknown" } };
  }
}
