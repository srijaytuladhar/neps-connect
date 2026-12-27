// Files are kept in the browser database as data URLs.
const MAX_CV = 2 * 1024 * 1024;

const readAsDataUrl = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

/** Scales a picture down and re-encodes it, so it stays small (and loses location data). */
export async function readImage(file: File, maxSide: number) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/webp", 0.82);
}

export async function readCv(file: File) {
  const header = await file.slice(0, 5).text();
  if (file.size > MAX_CV || header !== "%PDF-") throw new Error("Choose a PDF of up to 2 MB.");
  return {
    name: file.name.slice(0, 150),
    dataUrl: await readAsDataUrl(new Blob([file], { type: "application/pdf" })),
  };
}
