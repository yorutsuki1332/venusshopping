"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { formatHongKong, hkd } from "@/lib/pricing";
import type { Order } from "@/lib/types";

function statusLabel(order: Order) {
  if (order.status === "completed") return "已完成";
  if (order.status === "arrived") return "已到貨";
  if (order.status === "paid") return "已付款";
  if (order.paymentReported) return "已回報轉帳";
  return "待付款";
}

function matchesOrder(order: Order, query: string) {
  const haystack = [order.id, ...order.items.map((item) => item.title)].join(" ").toLowerCase();
  return haystack.includes(query);
}

export function AccountOrderList({ orders }: { orders: Order[] }) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const filtered = useMemo(
    () => (normalized ? orders.filter((order) => matchesOrder(order, normalized)) : orders),
    [normalized, orders],
  );

  if (orders.length === 0) {
    return (
      <p className="mt-8 text-center text-sm text-dust">
        還沒有綁定到這個帳號的訂單。
        <Link href="/checkout" className="ml-1 underline">
          去跟團登記
        </Link>
      </p>
    );
  }

  return (
    <div className="mt-5 space-y-4">
      <div className="flex items-center gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">搜尋訂單</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜尋訂單編號或商品名稱"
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
      {filtered.length === 0 ? (
        <p className="py-8 text-center text-sm text-dust">找不到符合的訂單。</p>
      ) : (
        <ul className="space-y-3">
          {filtered.map((order) => (
            <li key={order.id} className="rounded-2xl border border-seam bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link href={`/order/${order.id}`} className="break-all text-sm font-semibold text-ink underline">
                    {order.id}
                  </Link>
                  <p className="mt-1 text-xs text-pebble">{formatHongKong(order.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-bark">{hkd(order.total)}</p>
                  <p className="mt-0.5 text-xs text-mist">{statusLabel(order)}</p>
                </div>
              </div>
              <ul className="mt-3 space-y-1 text-xs text-stone">
                {order.items.map((item, index) => (
                  <li key={`${order.id}-${index}`}>
                    {item.title} ・ {item.spec} × {item.qty}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}