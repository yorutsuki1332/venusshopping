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

function waitingImages(db: { settings: { whatsappPendingImages?: { sender: string; url: string; at: string; placedOn: string }[] } }) {
  const cutoff = Date.now() - 30 * 60 * 1000;
  const images = (db.settings.whatsappPendingImages ?? []).filter((item) => Date.parse(item.at) >= cutoff);
  db.settings.whatsappPendingImages = images;
  return images;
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
      const receivedAt = new Date().toISOString();

      if (!text) {
        const latest = db.products.find(
          (product) =>
            product.status === "pending" &&
            product.source.sender === sender &&
            Date.now() - Date.parse(product.updatedAt) < 30 * 60 * 1000,
        );
        if (image) {
          waitingImages(db).push({
            sender,
            url: image,
            at: receivedAt,
            placedOn: latest ? latest.id : "",
          });
          if (latest) {
            latest.images.push(image);
            latest.updatedAt = receivedAt;
          }
        }
        if (messageId) db.settings.whatsappMessageIds = remember(seen, messageId);
        return image ? 1 : 0;
      }

      const held = waitingImages(db).filter((item) => item.sender === sender);
      const take = held.filter((item) => !item.placedOn || Date.now() - Date.parse(item.at) < 15 * 60 * 1000);
      db.settings.whatsappPendingImages = waitingImages(db).filter((item) => !take.includes(item));
      for (const item of take) {
        const host = db.products.find((product) => product.id === item.placedOn);
        if (!host) continue;
        host.images = host.images.filter((url) => url !== item.url);
      }
      const urls = [...(image ? [image] : []), ...take.map((item) => item.url)];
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
        },
        createdAt: receivedAt,
        updatedAt: receivedAt,
        publishedAt: null,
      }));
      db.products = [...createdProducts, ...db.products];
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
