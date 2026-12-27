import { randomBytes } from "crypto";
import type { Order, OrderMessage } from "./types";

export const ORDER_MESSAGE_MAX = 30;
export const ORDER_MESSAGE_TEXT_MAX = 500;

export function formatOrderMessageTime(iso: string) {
  const parts = new Intl.DateTimeFormat("zh-Hant-HK", {
    timeZone: "Asia/Hong_Kong",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(iso));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}/${get("month")}/${get("day")} ${get("hour")}:${get("minute")}`;
}

export function messageCount(order: Order) {
  return order.messages?.length ?? 0;
}

export function canPostOrderMessage(order: Order) {
  if (order.status === "completed") return { ok: false as const, error: "訂單已完成，留言區已關閉" };
  if (messageCount(order) >= ORDER_MESSAGE_MAX) {
    return { ok: false as const, error: "此訂單留言數已達上限，請直接聯絡店家" };
  }
  return { ok: true as const };
}

export function parseMessageText(raw: unknown) {
  const text = String(raw ?? "").trim().slice(0, ORDER_MESSAGE_TEXT_MAX);
  return text;
}

export function newOrderMessageId() {
  return `msg_${randomBytes(6).toString("hex")}`;
}

export function orderMessageImageUrls(order: Order) {
  return (order.messages ?? [])
    .map((message) => message.imageMediaId)
    .filter((url): url is string => Boolean(url));
}

export function mediaIdsFromUrls(urls: string[]) {
  return urls.flatMap((url) => {
    const match = url.match(/^\/api\/media\/([a-z0-9-]+)$/i);
    return match?.[1] ? [match[1]] : [];
  });
}

export type OrderMessageView = OrderMessage;