import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { del, get, put } from "@vercel/blob";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

function isVercelBlobConfigured(): boolean {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (token && token.trim().length > 0 && token !== "[SENSITIVE]") {
    return true;
  }
  return Boolean(process.env.VERCEL_OIDC_TOKEN && process.env.BLOB_STORE_ID);
}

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

  const safeName = sanitizeFileName(file.name);
  const uniquePrefix = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
  const storageKey = `${uniquePrefix}-${safeName}`;
  const mimeType = file.type || "application/octet-stream";

  if (isVercelBlobConfigured()) {
    const blob = await put(`documents/${storageKey}`, file, {
      access: "private",
      contentType: mimeType,
      addRandomSuffix: false,
    });
    return {
      storagePath: blob.pathname,
      fileName: safeName,
      mimeType,
      fileSize: file.size,
    };
  }

  const uploadRoot = getUploadRoot();
  await fs.mkdir(uploadRoot, { recursive: true });
  const fullPath = resolveSafeStoragePath(storageKey);

  const arrayBuffer = await file.arrayBuffer();
  await fs.writeFile(fullPath, Buffer.from(arrayBuffer));

  return {
    storagePath: storageKey,
    fileName: safeName,
    mimeType,
    fileSize: file.size,
  };
}

export async function saveTextDocument(
  storageName: string,
  content: string
): Promise<{ storagePath: string; fileSize: number }> {
  const safeName = sanitizeFileName(storageName);
  const buffer = Buffer.from(content, "utf-8");

  if (isVercelBlobConfigured()) {
    const blob = await put(`documents/${safeName}`, buffer, {
      access: "private",
      contentType: "text/plain",
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    return {
      storagePath: blob.pathname,
      fileSize: buffer.byteLength,
    };
  }

  const uploadRoot = getUploadRoot();
  await fs.mkdir(uploadRoot, { recursive: true });
  const fullPath = resolveSafeStoragePath(safeName);
  await fs.writeFile(fullPath, buffer);
  return {
    storagePath: safeName,
    fileSize: buffer.byteLength,
  };
}

export async function readStoredFile(storagePath: string): Promise<Buffer> {
  if (isVercelBlobConfigured()) {
    const result = await get(storagePath, { access: "private" });
    if (!result || result.statusCode !== 200 || !result.stream) {
      throw new Error("Stored document could not be retrieved from private storage.");
    }
    const arrayBuffer = await new Response(result.stream).arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  const fullPath = resolveSafeStoragePath(storagePath);
  return fs.readFile(fullPath);
}

export async function deleteStoredFile(storagePath: string): Promise<void> {
  if (isVercelBlobConfigured()) {
    await del(storagePath);
    return;
  }

  const fullPath = resolveSafeStoragePath(storagePath);
  try {
    await fs.unlink(fullPath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      throw err;
    }
  }
}
