import type { Order, OrderMessage } from "./types";
import {
  canPostOrderMessage,
  newOrderMessageId,
  ORDER_MESSAGE_TEXT_MAX,
  parseMessageText,
} from "./order-messages";

type PostResult =
  | { error: string; status: 400 | 404 }
  | { message: OrderMessage; hasUnreadCustomerMessage: boolean };

export function appendOrderMessageRecord(
  order: Order,
  sender: OrderMessage["sender"],
  rawText: unknown,
  imageMediaId?: string,
): PostResult {
  const gate = canPostOrderMessage(order);
  if (!gate.ok) return { error: gate.error, status: 400 };

  const text = parseMessageText(rawText);
  const hasImage = Boolean(imageMediaId);
  if (!text && !hasImage) {
    return { error: "請輸入文字或選擇圖片", status: 400 };
  }
  if (String(rawText ?? "").trim().length > ORDER_MESSAGE_TEXT_MAX) {
    return { error: `留言最多 ${ORDER_MESSAGE_TEXT_MAX} 字`, status: 400 };
  }

  const message: OrderMessage = {
    id: newOrderMessageId(),
    sender,
    text,
    createdAt: new Date().toISOString(),
  };
  if (imageMediaId) message.imageMediaId = imageMediaId;

  order.messages ??= [];
  order.messages.push(message);
  order.hasUnreadCustomerMessage = sender === "customer";

  return {
    message,
    hasUnreadCustomerMessage: Boolean(order.hasUnreadCustomerMessage),
  };
}