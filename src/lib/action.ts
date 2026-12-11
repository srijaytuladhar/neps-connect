import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { ActionFailure, assertActor, runAction, type ActionResult } from "./action-core";
import { getCurrentUser, type CurrentUser } from "./auth/session";
import { rateLimit, rateLimitKey } from "./ratelimit";

export { ActionFailure, type ActionResult };

/** For actions that anyone may call (sign up, sign in, password reset). */
export function publicAction<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  handler: (data: z.output<S>) => Promise<T>,
) {
  return runAction(schema, input, handler, unstable_rethrow);
}

/** For actions that need a signed-in user. The user always comes from the session. */
export async function userAction<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  handler: (data: z.output<S>, user: CurrentUser) => Promise<T>,
  options: { verified?: boolean } = {},
): Promise<ActionResult<T>> {
  let user: CurrentUser;
  try {
    user = assertActor(await getCurrentUser(), options);
  } catch (error) {
    if (error instanceof ActionFailure) return { ok: false, error: { code: error.code } };
    throw error;
  }
  return runAction(schema, input, (data) => handler(data, user), unstable_rethrow);
}

export async function enforceRateLimit(
  scope: string,
  identifier: string,
  limit: number,
  windowSec: number,
) {
  const result = await rateLimit(rateLimitKey(scope, identifier), limit, windowSec);
  if (!result.ok) throw new ActionFailure("rate_limited");
}
