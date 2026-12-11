import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { isAllowedUpload, safeFileName, sniffContentType } from "./files";
import { processImage } from "./image";

const bytes = (text: string) => new TextEncoder().encode(text);
const photo = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: "#c00" } })
    .jpeg()
    .withExif({ IFD0: { Copyright: "private" } })
    .toBuffer();

describe("upload rules", () => {
  it("limits type and size per purpose", () => {
    expect(isAllowedUpload("CV", "application/pdf", 5 * 1024 * 1024)).toBe(true);
    expect(isAllowedUpload("CV", "application/pdf", 5 * 1024 * 1024 + 1)).toBe(false);
    expect(isAllowedUpload("CV", "image/png", 100)).toBe(false);
    expect(isAllowedUpload("AVATAR", "image/svg+xml", 100)).toBe(false);
    expect(isAllowedUpload("AVATAR", "image/png", 0)).toBe(false);
  });

  it("reads the type from the content, not the name", async () => {
    expect(sniffContentType(bytes("%PDF-1.7\n"))).toBe("application/pdf");
    expect(sniffContentType(await photo(4, 4))).toBe("image/jpeg");
    expect(sniffContentType(bytes("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffContentType(bytes("MZ executable"))).toBeNull();
  });

  it("cleans file names", () => {
    expect(safeFileName("..\\..\\etc/my cv.pdf")).toBe("my cv.pdf");
    expect(safeFileName('a"b;\r\n.pdf')).toBe("ab.pdf");
    expect(safeFileName("...", "cv.pdf")).toBe("cv.pdf");
  });
});

describe("image processing", () => {
  it("converts to WebP within the size limit and drops metadata", async () => {
    const result = await sharp(await processImage(await photo(3000, 1500), "COVER")).metadata();

    expect(result).toMatchObject({ format: "webp", width: 1600, height: 800 });
    expect(result.exif).toBeUndefined();
  });

  it("crops avatars square without enlarging small images", async () => {
    const large = await sharp(await processImage(await photo(900, 600), "AVATAR")).metadata();
    const small = await sharp(await processImage(await photo(100, 100), "AVATAR")).metadata();

    expect(large).toMatchObject({ width: 400, height: 400 });
    expect(small.width).toBe(100);
  });

  it("rejects a file that only pretends to be an image", async () => {
    await expect(processImage(bytes("ÿØÿ nonsense"), "AVATAR")).rejects.toThrow();
  });
});
