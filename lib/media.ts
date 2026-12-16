import { randomBytes } from "crypto";
import fs from "fs";
import path from "path";
import { deleteImageBytes, saveImageBytes, shopStoreKind, uploadDir } from "./db";

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

function sniff(buffer: Buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return "image/png";
  }
  if (buffer.length >= 6 && buffer.subarray(0, 4).toString("ascii") === "GIF8") {
    return "image/gif";
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

async function writeImage(buffer: Buffer, mime: string) {
  if (shopStoreKind() === "postgres") return saveImageBytes(buffer, mime);
  const name = `${Date.now()}-${randomBytes(4).toString("hex")}.${TYPES[mime]}`;
  fs.writeFileSync(path.join(uploadDir(), name), buffer);
  return `/uploads/${name}`;
}

export async function saveImageBuffer(buffer: Buffer) {
  if (buffer.length > 8 * 1024 * 1024) {
    throw new Error("單張圖片請小於 8MB");
  }
  const mime = sniff(buffer);
  if (!mime || !TYPES[mime]) {
    throw new Error("只接受 JPG、PNG、WEBP 或 GIF");
  }
  return writeImage(buffer, mime);
}

export async function saveImageFile(file: File) {
  if (file.size > 4 * 1024 * 1024) {
    throw new Error("單張圖片請小於 4MB");
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const sniffed = sniff(buffer);
  const claimed = TYPES[file.type] ? file.type : null;
  if (sniffed && claimed && sniffed !== claimed) {
    throw new Error("圖片格式與檔案內容不符");
  }
  if (!sniffed) {
    if (!claimed || !TYPES[claimed]) throw new Error("只接受 JPG、PNG、WEBP 或 GIF");
    return writeImage(buffer, claimed);
  }
  return saveImageBuffer(buffer);
}

export async function saveImageFiles(files: File[]) {
  const urls: string[] = [];
  for (const file of files) {
    if (!file || file.size === 0) continue;
    urls.push(await saveImageFile(file));
  }
  return urls;
}

const RECEIPT_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function mediaSrc(ref: string | null | undefined) {
  if (!ref) return "";
  if (ref.startsWith("/")) return ref;
  return `/api/media/${ref}`;
}

export async function saveReceiptFile(file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length > 500 * 1024) throw new Error("收據請小於 500KB");
  const mime = sniff(buffer);
  if (!mime || !RECEIPT_TYPES.has(mime)) throw new Error("收據只接受 JPG、PNG 或 WEBP");
  return writeImage(buffer, mime);
}

export async function deleteStoredMedia(url: string | null | undefined) {
  if (!url) return;
  const media = url.match(/^\/api\/media\/([a-z0-9-]+)$/i);
  if (media?.[1]) {
    await deleteImageBytes([media[1]]);
    return;
  }
  const upload = url.match(/^\/uploads\/([a-zA-Z0-9-]+\.(?:jpg|png|webp|gif))$/);
  if (!upload?.[1]) return;
  const file = path.join(uploadDir(), upload[1]);
  if (fs.existsSync(file)) fs.unlinkSync(file);
}
