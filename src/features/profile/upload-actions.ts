"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ActionFailure, userAction } from "@/lib/action";
import { db } from "@/lib/db";
import { deleteObject, putObject, readUpload, storageConfigured } from "@/lib/storage";
import { safeFileName, sniffContentType, UPLOAD_RULES, type UploadKind } from "@/lib/storage/files";
import { processImage } from "@/lib/storage/image";
import { id } from "@/lib/validation";

const finalizeSchema = z.object({ uploadId: id, fileName: z.string().max(500) });

/**
 * Second half of an upload: the browser has PUT the file to a temporary private
 * key. Check what it really is, compress images, and move it into place.
 */
export async function finalizeUpload(input: unknown) {
  return userAction(finalizeSchema, input, async ({ uploadId, fileName }, user) => {
    if (!storageConfigured()) throw new ActionFailure("unavailable");

    const pending = await db().pendingUpload.findFirst({
      where: { id: uploadId, userId: user.id, expiresAt: { gt: new Date() } },
    });
    if (!pending) throw new ActionFailure("not_found");
    const purpose = pending.purpose as UploadKind;

    try {
      const rule = UPLOAD_RULES[purpose];
      const bytes = await readUpload(pending.key, rule.maxBytes);
      const type = bytes && sniffContentType(bytes);
      if (!bytes || !type || !(rule.types as readonly string[]).includes(type)) {
        throw new ActionFailure("invalid_file");
      }

      if (purpose === "CV") {
        await saveCv(user.id, bytes, safeFileName(fileName, "cv.pdf"));
      } else {
        const image = await processImage(bytes, purpose).catch(() => {
          throw new ActionFailure("invalid_file");
        });
        await saveImage(user.id, purpose, pending.companyId, image);
      }
    } finally {
      // Valid or not, the temporary copy is finished with.
      await deleteObject("private", pending.key);
      await db().pendingUpload.deleteMany({ where: { id: pending.id } });
    }

    revalidatePath("/", "layout");
    return undefined;
  });
}

async function saveCv(userId: string, bytes: Uint8Array, fileName: string) {
  const key = `cv/${userId}/${randomUUID()}.pdf`;
  await putObject("private", key, bytes, "application/pdf");

  const previous = await db().user.findUniqueOrThrow({
    where: { id: userId },
    select: { currentCv: { select: { id: true, key: true } } },
  });
  const document = await db().document.create({
    data: { ownerId: userId, key, fileName, sizeBytes: bytes.byteLength },
  });
  await db().user.update({ where: { id: userId }, data: { currentCvId: document.id } });

  if (previous.currentCv) await discardCv(previous.currentCv);
}

/** A CV that was sent with a job application is kept, so the employer can still read it. */
async function discardCv(cv: { id: string; key: string }) {
  const { count } = await db().document.deleteMany({
    where: { id: cv.id, applications: { none: {} } },
  });
  if (count > 0) await deleteObject("private", cv.key);
}

async function saveImage(
  userId: string,
  purpose: "AVATAR" | "COVER" | "COMPANY_LOGO",
  companyId: string | null,
  image: Buffer,
) {
  if (purpose === "COMPANY_LOGO") {
    // Membership is checked again: it may have changed since the URL was signed.
    const member = companyId
      ? await db().companyMember.findUnique({
          where: { companyId_userId: { companyId, userId } },
          select: { company: { select: { id: true, logoKey: true } } },
        })
      : null;
    if (!member) throw new ActionFailure("forbidden");

    const key = `logos/${member.company.id}/${randomUUID()}.webp`;
    await putObject("public", key, image, "image/webp");
    await db().company.update({ where: { id: member.company.id }, data: { logoKey: key } });
    await deleteObject("public", member.company.logoKey);
    return;
  }

  const field = purpose === "AVATAR" ? "avatarKey" : "coverKey";
  const key = `${purpose === "AVATAR" ? "avatars" : "covers"}/${userId}/${randomUUID()}.webp`;
  await putObject("public", key, image, "image/webp");

  const previous = await db().user.findUniqueOrThrow({
    where: { id: userId },
    select: { avatarKey: true, coverKey: true },
  });
  await db().user.update({ where: { id: userId }, data: { [field]: key } });
  await deleteObject("public", previous[field]);
}

export async function removeImage(input: unknown) {
  const schema = z.object({ kind: z.enum(["AVATAR", "COVER"]) });
  return userAction(schema, input, async ({ kind }, user) => {
    const field = kind === "AVATAR" ? "avatarKey" : "coverKey";
    const previous = await db().user.findUniqueOrThrow({
      where: { id: user.id },
      select: { avatarKey: true, coverKey: true },
    });
    await db().user.update({ where: { id: user.id }, data: { [field]: null } });
    await deleteObject("public", previous[field]);
    revalidatePath("/", "layout");
    return undefined;
  });
}

export async function removeCv() {
  return userAction(z.object({}), {}, async (_data, user) => {
    const { currentCv } = await db().user.findUniqueOrThrow({
      where: { id: user.id },
      select: { currentCv: { select: { id: true, key: true } } },
    });
    if (currentCv) {
      await db().user.update({ where: { id: user.id }, data: { currentCvId: null } });
      await discardCv(currentCv);
    }
    revalidatePath("/", "layout");
    return undefined;
  });
}
