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

async function downloadImage(mediaId: string, token: string) {
  const meta = await fetch(`${GRAPH}/${mediaId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!meta.ok) return null;
  const body = (await meta.json()) as { url?: string };
  if (!body.url) return null;
  const file = await fetch(body.url, { headers: { Authorization: `Bearer ${token}` } });
  if (!file.ok) return null;
  const buffer = Buffer.from(await file.arrayBuffer());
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

function newestPending(db: { products: Product[] }, sender: string) {
  return db.products.find(
    (product) => product.status === "pending" && senderKey(product.source.sender) === senderKey(sender),
  );
}

function bindRecentImages(db: { products: Product[]; settings: { whatsappPendingImages?: { sender: string; url: string; at: string; placedOn: string }[] } }, sender: string) {
  const newest = newestPending(db, sender);
  if (!newest) return;
  const created = Date.parse(newest.createdAt);
  if (Date.now() - created > 10 * 60 * 1000) return;
  const loose = waitingImages(db).filter((item) => senderKey(item.sender) === senderKey(sender) && !item.placedOn);
  for (const item of loose) {
    const at = Date.parse(item.at);
    if (at < created - 3 * 60 * 1000 || at > created + 10 * 60 * 1000) continue;
    if (!newest.images.includes(item.url)) newest.images.push(item.url);
    item.placedOn = newest.id;
    newest.updatedAt = new Date().toISOString();
    newest.source.imageNote = "";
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
    if (mediaId && !token) console.log(JSON.stringify({ image: "missing WHATSAPP_TOKEN" }));
    if (mediaId && token) {
      try {
        image = (await downloadImage(mediaId, token)) ?? "";
      } catch (error) {
        console.log(JSON.stringify({ image: "download failed", message: error instanceof Error ? error.message : "unknown" }));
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
          bindRecentImages(db, sender);
        } else if (mediaId) {
          const newest = newestPending(db, sender);
          const note = token ? "圖片下載失敗" : "尚未設定 WHATSAPP_TOKEN";
          if (newest && Date.now() - Date.parse(newest.createdAt) < 10 * 60 * 1000) newest.source.imageNote = note;
          db.settings.whatsappImageNote = note;
        }
        if (messageId && image) db.settings.whatsappMessageIds = remember(seen, messageId);
        return image ? 1 : 0;
      }

      const recentCutoff = Date.now() - 3 * 60 * 1000;
      const held = waitingImages(db).filter(
        (item) => senderKey(item.sender) === senderKey(sender) && !item.placedOn && Date.parse(item.at) >= recentCutoff,
      );
      db.settings.whatsappPendingImages = waitingImages(db).filter((item) => !held.includes(item));
      const urls = [...new Set([...(image ? [image] : []), ...held.map((item) => item.url)])];
      const drafts = parseWhatsAppCatalog(text);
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
          imageNote: urls.length ? "" : db.settings.whatsappImageNote || "",
        },
        createdAt: receivedAt,
        updatedAt: receivedAt,
        publishedAt: null,
      }));
      db.products = [...createdProducts, ...db.products];
      if (urls.length) db.settings.whatsappImageNote = "";
      for (const item of held) item.placedOn = createdProducts[0]?.id ?? "";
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
