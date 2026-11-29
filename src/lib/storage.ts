import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export function getUploadRoot(): string {
  return path.resolve(process.cwd(), "storage", "uploads");
}

export function sanitizeFileName(originalName: string): string {
  const base = path.basename(originalName || "file");
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_");
  return cleaned.length > 0 ? cleaned : "document.bin";
}

export function resolveSafeStoragePath(storageName: string): string {
  const root = getUploadRoot();
  const base = path.basename(storageName);
  const resolved = path.resolve(root, base);
  if (!resolved.startsWith(root + path.sep)) {
    throw new Error("Invalid storage path");
  }
  return resolved;
}

export async function saveUploadedFile(file: File): Promise<{
  storagePath: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
}> {
  if (file.size <= 0) {
    throw new Error("Uploaded file is empty");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("File exceeds the 10 MB upload limit");
  }

  const uploadRoot = getUploadRoot();
  await fs.mkdir(uploadRoot, { recursive: true });

  const safeName = sanitizeFileName(file.name);
  const uniquePrefix = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
  const storagePath = `${uniquePrefix}-${safeName}`;
  const fullPath = resolveSafeStoragePath(storagePath);

  const arrayBuffer = await file.arrayBuffer();
  await fs.writeFile(fullPath, Buffer.from(arrayBuffer));

  return {
    storagePath,
    fileName: safeName,
    mimeType: file.type || "application/octet-stream",
    fileSize: file.size,
  };
}

export async function readStoredFile(storagePath: string): Promise<Buffer> {
  const fullPath = resolveSafeStoragePath(storagePath);
  return fs.readFile(fullPath);
}

export async function deleteStoredFile(storagePath: string): Promise<void> {
  const fullPath = resolveSafeStoragePath(storagePath);
  try {
    await fs.unlink(fullPath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      throw err;
    }
  }
}
