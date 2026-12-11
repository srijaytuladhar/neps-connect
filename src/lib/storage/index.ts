import "server-only";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export type Bucket = "public" | "private";

function config() {
  const {
    S3_ENDPOINT,
    S3_REGION,
    S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY,
    S3_PUBLIC_BUCKET,
    S3_PRIVATE_BUCKET,
    NEXT_PUBLIC_STORAGE_PUBLIC_URL,
  } = process.env;

  if (
    !S3_ENDPOINT ||
    !S3_REGION ||
    !S3_ACCESS_KEY_ID ||
    !S3_SECRET_ACCESS_KEY ||
    !NEXT_PUBLIC_STORAGE_PUBLIC_URL
  ) {
    return null;
  }
  return {
    endpoint: S3_ENDPOINT,
    region: S3_REGION,
    credentials: { accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY },
    buckets: {
      public: S3_PUBLIC_BUCKET || "public-media",
      private: S3_PRIVATE_BUCKET || "private-docs",
    },
  };
}

export const storageConfigured = () => config() !== null;

function connect() {
  const settings = config();
  if (!settings) throw new Error("File storage is not configured");
  const { buckets, ...options } = settings;
  const client = new S3Client({
    ...options,
    forcePathStyle: true,
    // S3-compatible services do not accept the SDK's newer default checksums.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return { client, buckets };
}

/** A short-lived URL the browser can PUT one file of exactly this type and size to. */
export function presignUpload(key: string, contentType: string, size: number) {
  const { client, buckets } = connect();
  const command = new PutObjectCommand({
    Bucket: buckets.private,
    Key: key,
    ContentType: contentType,
    ContentLength: size,
  });
  return getSignedUrl(client, command, { expiresIn: 300 });
}

export function presignDownload(key: string, fileName: string) {
  const { client, buckets } = connect();
  const command = new GetObjectCommand({
    Bucket: buckets.private,
    Key: key,
    ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
  });
  return getSignedUrl(client, command, { expiresIn: 60 });
}

/** Reads an uploaded object, or null if it is missing or larger than allowed. */
export async function readUpload(key: string, maxBytes: number) {
  const { client, buckets } = connect();
  try {
    const target = { Bucket: buckets.private, Key: key };
    const head = await client.send(new HeadObjectCommand(target));
    if (!head.ContentLength || head.ContentLength > maxBytes) return null;
    const object = await client.send(new GetObjectCommand(target));
    return (await object.Body?.transformToByteArray()) ?? null;
  } catch (error) {
    if (error instanceof Error && ["NotFound", "NoSuchKey"].includes(error.name)) return null;
    throw error;
  }
}

export async function putObject(
  bucket: Bucket,
  key: string,
  body: Uint8Array,
  contentType: string,
) {
  const { client, buckets } = connect();
  await client.send(
    new PutObjectCommand({
      Bucket: buckets[bucket],
      Key: key,
      Body: body,
      ContentType: contentType,
      // Keys are never reused, so public files can be cached indefinitely.
      CacheControl: bucket === "public" ? "public, max-age=31536000, immutable" : "no-store",
    }),
  );
}

/** Best effort: a leftover object must not fail the user's request. */
export async function deleteObject(bucket: Bucket, key: string | null | undefined) {
  if (!key || !storageConfigured()) return;
  try {
    const { client, buckets } = connect();
    await client.send(new DeleteObjectCommand({ Bucket: buckets[bucket], Key: key }));
  } catch (error) {
    console.error("object delete failed:", error instanceof Error ? error.name : "unknown");
  }
}
