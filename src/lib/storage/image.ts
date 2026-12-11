import sharp from "sharp";

export const IMAGE_PRESETS = {
  AVATAR: { width: 400, height: 400, fit: "cover" },
  COVER: { width: 1600, height: 1600, fit: "inside" },
  COMPANY_LOGO: { width: 400, height: 400, fit: "inside" },
} as const;

/**
 * Re-encodes to WebP (quality 75). Re-encoding also strips metadata such as the
 * GPS position in phone photos. Throws for files that are not real images.
 */
export async function processImage(bytes: Uint8Array, preset: keyof typeof IMAGE_PRESETS) {
  return sharp(bytes, { limitInputPixels: 40_000_000 }) // refuses decompression bombs
    .rotate() // apply the camera orientation before it is stripped
    .resize({ ...IMAGE_PRESETS[preset], withoutEnlargement: true })
    .webp({ quality: 75 })
    .toBuffer();
}
