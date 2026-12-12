import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { presignDownload, storageConfigured } from "@/lib/storage";

/**
 * Redirects to a one-minute signed URL, for the owner and for admins of a company
 * that received this CV with an application.
 */
export async function GET(_request: Request, context: { params: Promise<{ documentId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });

  const { documentId } = await context.params;
  const document = await db().document.findFirst({
    where: {
      id: documentId,
      OR: [
        { ownerId: user.id },
        {
          applications: { some: { job: { company: { members: { some: { userId: user.id } } } } } },
        },
      ],
    },
    select: { key: true, fileName: true },
  });
  // The same answer for "not yours" and "does not exist".
  if (!document) return new Response(null, { status: 404 });
  if (!storageConfigured()) return new Response(null, { status: 503 });

  return new Response(null, {
    status: 302,
    headers: {
      Location: await presignDownload(document.key, document.fileName),
      "Cache-Control": "no-store",
    },
  });
}
