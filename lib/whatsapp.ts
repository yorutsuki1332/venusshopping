import { createHmac, timingSafeEqual } from "crypto";
import { revalidatePath } from "next/cache";
import { assignImages } from "./assign-images";
import { newId, withDb } from "./db";
import { saveImageBuffer } from "./media";
import { parseWhatsAppCatalog } from "./parser";
import type { Product } from "./types";

const GRAPH = "https://graph.facebook.com/v21.0";

type WaMessage = {
  id?: string;
  from?: string;
  timestamp?: string;
  type?: string;
  text?: { body?: string };
  image?: { id?: string; caption?: string };
};

type WaPayload = {
  entry?: {
    changes?: {
      value?: { messages?: WaMessage[] };
    }[];
  }[];
};

export function signaturesMatch(rawBody: string, header: string | null, secret: string) {
  if (!header?.startsWith("sha256=")) return false;
  const given = Buffer.from(header.slice("sha256=".length), "hex");
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  if (given.length !== expected.length) return false;
  return timingSafeEqual(given, expected);
}

function messagesOf(payload: WaPayload) {
  const messages: WaMessage[] = [];
  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const message of change.value?.messages ?? []) messages.push(message);
    }
  }
  return messages;
}

function graphFailure(status: number, raw: string) {
  let code = "";
  let message = "";
  try {
    const parsed = JSON.parse(raw) as { error?: { code?: number; message?: string } };
    code = parsed.error?.code ? String(parsed.error.code) : "";
    message = parsed.error?.message ?? "";
  } catch {
    message = raw.replace(/\s+/g, " ").trim();
  }
  if (code === "190" || /access token|session has expired|OAuthException/i.test(message)) {
    return "WHATSAPP_TOKEN 已過期";
  }
  const brief = message.replace(/\s+/g, " ").trim().slice(0, 40);
  return `圖片下載失敗 ${code || status}${brief ? ` ${brief}` : ""}`;
}

async function fetchBytes(url: string, token: string, withAuth: boolean) {
  return fetch(url, {
    headers: {
      ...(withAuth ? { Authorization: `Bearer ${token}` } : {}),
      "User-Agent": "venusshopping",
    },
    redirect: "manual",
  });
}

async function downloadBytes(url: string, token: string) {
  let current = url;
  let withAuth = true;
  for (let hop = 0; hop < 4; hop += 1) {
    const response = await fetchBytes(current, token, withAuth);
    if (response.status >= 300 && response.status < 400) {
      const next = response.headers.get("location");
      if (!next) throw new Error(`圖片下載失敗 ${response.status}`);
      current = new URL(next, current).toString();
      withAuth = false;
      continue;
    }
    if (!response.ok && !withAuth) {
      const retry = await fetchBytes(current, token, true);
      if (retry.ok) return Buffer.from(await retry.arrayBuffer());
      throw new Error(graphFailure(retry.status, await retry.text()));
    }
    if (!response.ok) throw new Error(graphFailure(response.status, await response.text()));
    return Buffer.from(await response.arrayBuffer());
  }
  throw new Error("圖片下載失敗 轉址過多");
}

async function downloadImage(mediaId: string, token: string) {
  const meta = await fetch(`${GRAPH}/${mediaId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!meta.ok) throw new Error(graphFailure(meta.status, await meta.text()));
  const body = (await meta.json()) as { url?: string };
  if (!body.url) throw new Error("圖片下載失敗 沒有網址");
  const buffer = await downloadBytes(body.url, token);
  return saveImageBuffer(buffer);
}

function remember(ids: string[], messageId: string) {
  return [...ids.filter((id) => id !== messageId), messageId].slice(-200);
}

function senderKey(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits || value.trim();
}

function waitingImages(db: { settings: { whatsappPendingImages?: { sender: string; url: string; at: string; placedOn: string }[] } }) {
  const cutoff = Date.now() - 30 * 60 * 1000;
  const images = (db.settings.whatsappPendingImages ?? []).filter((item) => Date.parse(item.at) >= cutoff);
  db.settings.whatsappPendingImages = images;
  return images;
}

function pendingBatch(db: { products: Product[] }, sender: string) {
  const cutoff = Date.now() - 3 * 60 * 1000;
  return db.products
    .filter(
      (product) =>
        product.status === "pending" &&
        senderKey(product.source.sender) === senderKey(sender) &&
        Date.parse(product.createdAt) >= cutoff,
    )
    .reverse();
}

function looseImages(
  db: { settings: { whatsappPendingImages?: { sender: string; url: string; at: string; placedOn: string }[] } },
  sender: string,
) {
  const cutoff = Date.now() - 3 * 60 * 1000;
  return waitingImages(db)
    .filter((item) => senderKey(item.sender) === senderKey(sender) && !item.placedOn && Date.parse(item.at) >= cutoff)
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

function placeImage(product: Product, item: { url: string; placedOn: string }) {
  if (!product.images.includes(item.url)) product.images.push(item.url);
  item.placedOn = product.id;
  product.updatedAt = new Date().toISOString();
  product.source.imageNote = "";
}

function bindOneToOne(
  db: { products: Product[]; settings: { whatsappPendingImages?: { sender: string; url: string; at: string; placedOn: string }[] } },
  sender: string,
) {
  const empty = pendingBatch(db, sender).filter((product) => product.images.length === 0);
  const loose = looseImages(db, sender);
  const count = Math.min(empty.length, loose.length);
  for (let index = 0; index < count; index += 1) {
    const product = empty[index];
    const item = loose[index];
    if (product && item) placeImage(product, item);
  }
}

export async function ingestWhatsAppPayload(payload: WaPayload) {
  const token = process.env.WHATSAPP_TOKEN ?? "";
  let created = 0;
  for (const message of messagesOf(payload)) {
    const messageId = message.id?.trim() ?? "";
    const sender = message.from?.trim() || "WhatsApp";
    const text = (message.type === "image" ? message.image?.caption : message.text?.body)?.trim() ?? "";
    const mediaId = message.type === "image" ? message.image?.id?.trim() ?? "" : "";
    if (!text && !mediaId) continue;

    let image = "";
    let imageError = "";
    if (mediaId && !token) imageError = "尚未設定 WHATSAPP_TOKEN";
    if (mediaId && token) {
      try {
        image = (await downloadImage(mediaId, token)) ?? "";
        if (!image) imageError = "圖片下載失敗";
      } catch (error) {
        imageError = error instanceof Error ? error.message : "圖片下載失敗";
        console.log(JSON.stringify({ image: "download failed", message: imageError }));
        image = "";
      }
    }

    const saved = await withDb((db) => {
      const seen = db.settings.whatsappMessageIds ?? [];
      if (messageId && seen.includes(messageId)) return 0;
      const messageAt = Number(message.timestamp) > 0 ? new Date(Number(message.timestamp) * 1000).toISOString() : new Date().toISOString();
      const receivedAt = new Date().toISOString();

      if (!text) {
        if (image) {
          waitingImages(db).push({ sender, url: image, at: messageAt, placedOn: "" });
          bindOneToOne(db, sender);
        } else if (mediaId) {
          const waiting = pendingBatch(db, sender).find((product) => product.images.length === 0);
          const note = imageError || "圖片下載失敗";
          if (waiting) waiting.source.imageNote = note;
          db.settings.whatsappImageNote = note;
        }
        if (messageId && image) db.settings.whatsappMessageIds = remember(seen, messageId);
        return image ? 1 : 0;
      }

      const drafts = parseWhatsAppCatalog(text);
      const own = image ? [image] : [];
      const held = looseImages(db, sender).slice(0, Math.max(drafts.length - own.length, 0));
      const urls = [...own, ...held.map((item) => item.url)];
      const { buckets } = assignImages(drafts.length, urls);
      const createdProducts: Product[] = drafts.map((draft, index) => ({
        id: newId("p"),
        status: "pending",
        brand: draft.brand,
        title: draft.title,
        subtitle: draft.subtitle,
        description: draft.description,
        badge: draft.badge,
        quote: draft.quote,
        cutoff: draft.cutoff,
        arrival: draft.arrival,
        unit: draft.unit,
        origPrice: draft.origPrice,
        tiers: draft.tiers,
        specs: draft.specs,
        images: buckets[index] ?? [],
        joined: 0,
        source: {
          channel: "whatsapp",
          sender,
          text: draft.raw,
          receivedAt,
          imageNote: (buckets[index]?.length ?? 0) > 0 ? "" : imageError || db.settings.whatsappImageNote || "",
        },
        createdAt: receivedAt,
        updatedAt: receivedAt,
        publishedAt: null,
      }));
      db.products = [...createdProducts, ...db.products];
      held.forEach((item, index) => {
        const product = createdProducts[own.length + index];
        if (product) item.placedOn = product.id;
      });
      if (urls.length) db.settings.whatsappImageNote = "";
      bindOneToOne(db, sender);
      if (messageId) db.settings.whatsappMessageIds = remember(seen, messageId);
      return createdProducts.length;
    });
    created += saved;
  }

  if (created > 0) {
    revalidatePath("/admin");
    revalidatePath("/admin/products");
  }
  return { created, messages: messagesOf(payload).length };
}
