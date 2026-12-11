import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db().$queryRaw`SELECT 1`;
    return Response.json({ ok: true });
  } catch (error) {
    // Error name only: messages can contain connection strings.
    console.error("health check failed:", error instanceof Error ? error.name : "unknown");
    return Response.json({ ok: false }, { status: 503 });
  }
}
