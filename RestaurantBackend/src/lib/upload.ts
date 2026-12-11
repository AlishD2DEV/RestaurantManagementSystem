import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { ValidationError } from "@/errors/CustomError";

/**
 * Product images live in UPLOADS_DIR (default ./uploads inside the backend
 * folder), which can be pointed anywhere with the env var of the same name.
 */
export const uploadsDir = path.resolve(
  process.env.UPLOADS_DIR ?? path.join(process.cwd(), "uploads"),
);
export const productImagesDir = path.join(uploadsDir, "products");

export const PRODUCT_IMAGE_URL_PREFIX = "/uploads/products/";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const PRODUCT_IMAGE_PATH =
  /^\/uploads\/products\/[0-9a-f-]{36}\.(jpg|png|webp|gif)$/;

export const ensureUploadDirs = () => {
  fs.mkdirSync(productImagesDir, { recursive: true });
};

type ImageExt = "jpg" | "png" | "webp" | "gif";

// Trust the bytes, not the Content-Type header or the file name.
const sniffExtension = (buf: Buffer): ImageExt | null => {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (
    buf
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  )
    return "png";
  if (
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  )
    return "webp";
  if (buf.toString("ascii", 0, 3) === "GIF") return "gif";
  return null;
};

export const saveProductImage = async (buf: Buffer) => {
  const ext = sniffExtension(buf);
  if (!ext)
    throw new ValidationError({
      image: "Only JPG, PNG, WebP or GIF images are allowed",
    });
  ensureUploadDirs();
  const fileName = `${randomUUID()}.${ext}`;
  await fs.promises.writeFile(path.join(productImagesDir, fileName), buf);
  return `${PRODUCT_IMAGE_URL_PREFIX}${fileName}`;
};

export const deleteProductImage = async (imagePath?: string | null) => {
  if (!imagePath || !PRODUCT_IMAGE_PATH.test(imagePath)) return;
  try {
    await fs.promises.rm(
      path.join(productImagesDir, path.basename(imagePath)),
      {
        force: true,
      },
    );
  } catch (error) {
    console.log(error);
  }
};
