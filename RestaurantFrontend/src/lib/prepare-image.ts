export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/**
 * Shrinks a picked image before upload: longest side at most `maxSide` px, saved
 * as WebP. Every product image then has a similar size, which keeps the billing
 * grid light and uniform. Falls back to the original file if anything fails.
 * GIFs are left alone so animations are not flattened.
 */
export async function prepareImage(file: File, maxSide = 800): Promise<File> {
  if (file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", 0.85),
    );
    if (!blob || blob.type !== "image/webp") return file;
    if (scale === 1 && blob.size >= file.size) return file;
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.webp`, {
      type: "image/webp",
    });
  } catch {
    return file;
  }
}