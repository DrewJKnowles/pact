import { del, get, put } from "@vercel/blob";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const UPLOADS = path.join(process.cwd(), "data", "uploads");
const VISION = path.join(process.cwd(), "assets", "vision");

const TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export function imageExtension(contentType: string): string | null {
  return TYPES[contentType] ?? null;
}

function safeName(pathname: string): string {
  if (!/^[a-zA-Z0-9._-]+$/.test(pathname)) {
    throw new Error("Invalid media path.");
  }
  return pathname;
}

export async function storeImage(
  bytes: Buffer,
  contentType: string,
): Promise<{ storage: "local" | "blob"; pathname: string }> {
  const extension = imageExtension(contentType);
  if (!extension) throw new Error("Use a JPEG, PNG, WebP, or GIF.");
  if (bytes.length === 0) throw new Error("That file is empty.");
  if (bytes.length > MAX_IMAGE_BYTES) throw new Error("Images need to be under 8 MB.");

  const filename = `${crypto.randomUUID()}${extension}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`pact/${filename}`, bytes, {
      access: "private",
      contentType,
      addRandomSuffix: false,
    });
    return { storage: "blob", pathname: blob.pathname };
  }

  await mkdir(UPLOADS, { recursive: true });
  await writeFile(path.join(UPLOADS, filename), bytes);
  return { storage: "local", pathname: filename };
}

export async function readStored(storage: "local" | "blob" | "static", pathname: string) {
  if (storage === "blob") {
    const result = await get(pathname, { access: "private" });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    return { stream: result.stream, contentType: result.blob.contentType };
  }

  const root = storage === "static" ? VISION : UPLOADS;
  const file = path.join(root, safeName(pathname));
  const bytes = await readFile(file);
  return { stream: bytes, contentType: null as string | null };
}

export async function removeStored(storage: "local" | "blob" | "static", pathname: string) {
  if (storage === "static") return;
  if (storage === "blob") {
    await del(pathname);
    return;
  }
  await unlink(path.join(UPLOADS, safeName(pathname))).catch(() => undefined);
}
