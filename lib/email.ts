import { after } from "next/server";
import { Resend } from "resend";
import { readDb } from "./db";
import { defaultDelivery, deliverySummary } from "./order-flow";
import { hkd } from "./pricing";
import type { Order } from "./types";

function fromAddress() {
  const raw = (process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev").trim();
  if (raw.includes("<")) return raw;
  return `女神又shopping <${raw}>`;
}

function skip(order: Order, reason: string) {
  console.warn(JSON.stringify({ email: "skip", orderId: order.id, reason }));
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    if (char === "&") return "&amp;";
    if (char === "<") return "&lt;";
    if (char === ">") return "&gt;";
    if (char === '"') return "&quot;";
    return "&#39;";
  });
}

function canSend(order: Order) {
  if (!order.email?.trim()) {
    skip(order, "no recipient");
    return false;
  }
  if (!process.env.RESEND_API_KEY?.trim()) {
    skip(order, "no RESEND_API_KEY");
    return false;
  }
  return true;
}

async function deliver(order: Order, subject: string, html: string) {
  if (!canSend(order)) return;
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: fromAddress(),
      to: [order.email.trim()],
      subject,
      html,
    });
    if (error) {
      console.error(JSON.stringify({ email: "error", orderId: order.id, message: error.message }));
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "failed";
    console.error(JSON.stringify({ email: "throw", orderId: order.id, message }));
  }
}

function itemLines(order: Order) {
  return order.items
    .map(
      (item) =>
        `<li>${escapeHtml(item.title)} ・ ${escapeHtml(item.spec)} × ${item.qty} ・ ${escapeHtml(hkd(item.unitPrice * item.qty))}</li>`,
    )
    .join("");
}

export async function sendOrderCreatedEmail(order: Order, origin: string) {
  if (!canSend(order)) return;
  try {
    const settings = (await readDb()).settings;
    const parts = [
      `<p>我們已收到訂單 ${escapeHtml(order.id)}。</p>`,
      `<ul>${itemLines(order)}</ul>`,
      `<p>總額 ${escapeHtml(hkd(order.total))}</p>`,
    ];
    if (settings.fpsId) {
      const name = settings.fpsName ? `（${escapeHtml(settings.fpsName)}）` : "";
      parts.push(`<p>轉數快：${escapeHtml(settings.fpsId)}${name}。轉帳時請在備註填上訂單編號。</p>`);
    }
    if (settings.alipayQrMediaId) parts.push("<p>支付寶收款碼請到訂單頁查看。</p>");
    if (!settings.fpsId && !settings.alipayQrMediaId) {
      parts.push("<p>店家設定收款資料中，請稍後到訂單頁查看付款方式。</p>");
    }
    if (origin) parts.push(`<p><a href="${escapeHtml(`${origin}/order/${order.id}`)}">查看訂單</a></p>`);
    await deliver(order, `女神又shopping 訂單 ${order.id}`, parts.join(""));
  } catch (error) {
    const message = error instanceof Error ? error.message : "failed";
    console.error(JSON.stringify({ email: "throw", orderId: order.id, message }));
  }
}

export async function sendOrderPaidEmail(order: Order) {
  try {
    const html = `<p>訂單 ${escapeHtml(order.id)} 已確認收款，我們會安排訂貨。</p><p>總額 ${escapeHtml(hkd(order.total))}</p>`;
    await deliver(order, `女神又shopping 已確認收款 ${order.id}`, html);
  } catch (error) {
    const message = error instanceof Error ? error.message : "failed";
    console.error(JSON.stringify({ email: "throw", orderId: order.id, message }));
  }
}

export async function sendOrderArrivedEmail(order: Order) {
  try {
    const summary = escapeHtml(deliverySummary(order.delivery ?? defaultDelivery())).replaceAll("\n", "<br>");
    const html = `<p>訂單 ${escapeHtml(order.id)} 的貨品已到貨。</p><p>${summary}</p>`;
    await deliver(order, `女神又shopping 貨品已到貨 ${order.id}`, html);
  } catch (error) {
    const message = error instanceof Error ? error.message : "failed";
    console.error(JSON.stringify({ email: "throw", orderId: order.id, message }));
  }
}

/** 回應送出後再寄信，避免未 await 被 Serverless 中斷；函式內部已 try/catch。 */
export function queueOrderEmail(task: () => Promise<void>) {
  after(() => {
    void task().catch((error) => {
      const message = error instanceof Error ? error.message : "failed";
      console.error(JSON.stringify({ email: "after-throw", message }));
    });
  });
}
