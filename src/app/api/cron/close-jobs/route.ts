import { isAuthorizedCron } from "@/lib/cron";
import { db } from "@/lib/db";
import { requireEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Tidies the status. Applications are already refused from the deadline itself. */
export async function GET(request: Request) {
  if (!isAuthorizedCron(request.headers.get("authorization"), process.env.CRON_SECRET ?? "")) {
    return Response.json({ ok: false }, { status: 401 });
  }
  requireEnv("CRON_SECRET"); // rejects a secret that is too short

  const now = new Date();
  const { count } = await db().job.updateMany({
    where: { status: "OPEN", deadline: { lte: now } },
    data: { status: "CLOSED", closedAt: now },
  });
  return Response.json({ ok: true, closed: count });
}
