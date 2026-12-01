import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { put } from "@vercel/blob";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function saveUploadedImage(file: File): Promise<string> {
  const ext = ALLOWED_TYPES[file.type];
  if (!ext) {
    throw new Error("Format file tidak didukung. Gunakan JPG, PNG, atau WebP.");
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Ukuran file maksimal 5 MB.");
  }

  const fileName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;

  // Production (Vercel): gunakan Vercel Blob jika token tersedia
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`arisankuy/${fileName}`, file, {
      access: "public",
      contentType: file.type,
    });
    return blob.url;
  }

  // Fallback Local Development: simpan ke public/uploads/
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });

  const fullPath = path.join(uploadDir, fileName);
  await writeFile(fullPath, buffer);
  return `/uploads/${fileName}`;
}
