"use client";

import { useMemo, useState } from "react";
import { DeleteOrderButton } from "@/components/admin/DeleteOrderButton";
import { OrderActions } from "@/components/admin/OrderActions";
import { OrderMessagesPanel } from "@/components/admin/OrderMessagesPanel";
import { ReceiptThumb } from "@/components/admin/ReceiptThumb";
import { formatHongKong, hkd } from "@/lib/pricing";
import type { Order, OrderStatus } from "@/lib/types";

const statusLabel: Record<OrderStatus, string> = {
  pending: "已生成",
  paid: "已付款",
  arrived: "已到貨",
  completed: "已完成",
};

export type AdminOrderCard = Order & {
  receiptSrc: string;
  deliveryText: string;
  notice: string;
};

function matchesOrder(order: AdminOrderCard, query: string) {
  const haystack = [order.id, order.name, order.phone, order.email, order.contact, ...order.items.map((item) => item.title)]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

export function AdminOrdersBoard({ orders }: { orders: AdminOrderCard[] }) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const filtered = useMemo(
    () => (normalized ? orders.filter((order) => matchesOrder(order, normalized)) : orders),
    [normalized, orders],
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">搜尋訂單</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜尋訂單編號、商品、顧客姓名或電話"
            className="w-full rounded-2xl border border-hem bg-white px-3 py-2.5 text-sm"
          />
        </label>
        {query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="shrink-0 rounded-2xl bg-sand px-3 py-2.5 text-xs font-semibold text-cocoa"
          >
            清除
          </button>
        ) : null}
      </div>
      {orders.length === 0 ? <p className="text-sm text-pebble">還沒有人跟團。</p> : null}
      {orders.length > 0 && filtered.length === 0 ? <p className="text-sm text-pebble">找不到符合的訂單。</p> : null}
      <ul className="space-y-3">
        {filtered.map((order) => {
          const messages = order.messages ?? [];
          const messagesSyncKey = messages.map((message) => message.id).join(",") || "empty";
          return (
            <li key={order.id} className="rounded-3xl border border-line bg-paper p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-bold">{order.name}</h2>
                <div className="flex flex-wrap items-center gap-2">
                  {order.hasUnreadCustomerMessage ? (
                    <span className="rounded-full bg-danger px-2 py-0.5 text-caption font-bold text-white">新留言</span>
                  ) : null}
                  <span className="text-xs text-pebble">{formatHongKong(order.createdAt)}</span>
                </div>
              </div>
              <p className="mt-1 text-xs text-mist">
                {order.phone}
                {order.email ? ` ・ ${order.email}` : ""}
                {order.contact ? ` ・ ${order.contact}` : ""}
              </p>
              {order.remark ? <p className="mt-1 text-xs text-stone">備註：{order.remark}</p> : null}
              <p className="mt-2 whitespace-pre-wrap text-xs text-stone">{order.deliveryText}</p>
              <ul className="mt-3 space-y-1 text-sm">
                {order.items.map((item, index) => (
                  <li key={`${item.productId}-${index}`}>
                    {item.title} ・ {item.spec} × {item.qty} ・ {hkd(item.unitPrice * item.qty)}
                  </li>
                ))}
              </ul>
              <p className="mt-2 font-bold">
                {hkd(order.total)}
                <span className="ml-2 text-xs font-semibold text-sage-ink">
                  {statusLabel[order.status]}
                  {order.status === "pending" && order.paymentReported ? " ・ 已回報轉帳" : ""}
                </span>
              </p>
              <p className="mt-1 break-all text-caption text-pebble">訂單編號 {order.id}</p>
              {order.paidAt ? <p className="mt-1 text-caption text-pebble">確認收款 {formatHongKong(order.paidAt)}</p> : null}
              {order.arrivedAt ? <p className="mt-1 text-caption text-pebble">到貨 {formatHongKong(order.arrivedAt)}</p> : null}
              {order.completedAt ? <p className="mt-1 text-caption text-pebble">完成 {formatHongKong(order.completedAt)}</p> : null}
              {order.receiptSrc ? <ReceiptThumb src={order.receiptSrc} /> : null}
              <OrderMessagesPanel
                orderId={order.id}
                status={order.status}
                messages={messages}
                messagesSyncKey={`${messagesSyncKey}:${messages.length}`}
                hasUnread={Boolean(order.hasUnreadCustomerMessage)}
              />
              <OrderActions orderId={order.id} status={order.status} notice={order.notice} />
              <DeleteOrderButton orderId={order.id} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}