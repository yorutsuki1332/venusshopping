"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { OrderStatus } from "@/lib/types";

const actions: { status: OrderStatus; label: string }[] = [
  { status: "pending", label: "改回已生成" },
  { status: "paid", label: "確認已付款" },
  { status: "arrived", label: "標記已到貨" },
  { status: "completed", label: "標記已完成" },
];

export function OrderActions({ orderId, status, notice }: { orderId: string; status: OrderStatus; notice: string }) {
  const router = useRouter();
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function update(next: OrderStatus) {
    setPending(next);
    setError("");
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error || "沒有更新");
        return;
      }
      router.refresh();
    } catch {
      setError("網路連線失敗，請再試一次");
    } finally {
      setPending("");
    }
  }

  async function copyNotice() {
    setError("");
    try {
      await navigator.clipboard.writeText(notice);
      setCopied(true);
    } catch {
      setCopied(false);
      setError("這個瀏覽器沒有複製到剪貼簿");
    }
  }

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {actions
        .filter((action) => action.status !== status)
        .map((action) => (
          <button
            key={action.status}
            type="button"
            disabled={pending !== ""}
            onClick={() => void update(action.status)}
            className="rounded-full bg-sand px-3 py-1.5 text-xs font-semibold text-cocoa disabled:bg-mute"
          >
            {pending === action.status ? "更新中…" : action.label}
          </button>
        ))}
      <button type="button" onClick={() => void copyNotice()} className="rounded-full bg-sand px-3 py-1.5 text-xs font-semibold text-cocoa">
        {copied ? "已複製到貨通知" : "複製到貨通知文案"}
      </button>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </div>
  );
}
