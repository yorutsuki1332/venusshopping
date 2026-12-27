"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { hkd } from "@/lib/pricing";
import type { OrderStatus } from "@/lib/types";
import { compressReceipt } from "./compress-receipt";

export function OrderPayment({
  orderId,
  total,
  fpsId,
  fpsName,
  alipaySrc,
  status,
  paymentReported,
  receiptSrc,
}: {
  orderId: string;
  total: number;
  fpsId: string;
  fpsName: string;
  alipaySrc: string;
  status: OrderStatus;
  paymentReported: boolean;
  receiptSrc: string;
}) {
  const router = useRouter();
  const [copied, setCopied] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const canReport = status === "pending";
  const hasMethod = Boolean(fpsId || alipaySrc);

  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setError("");
    } catch {
      setCopied("");
      setError("這個瀏覽器沒有複製到剪貼簿");
    }
  }

  async function report(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("receipt");
    const file = input instanceof HTMLInputElement ? input.files?.[0] : undefined;
    if (!file) {
      setError("請選擇付款收據");
      return;
    }
    setPending(true);
    setError("");
    try {
      const receipt = await compressReceipt(file);
      const body = new FormData();
      body.set("receipt", receipt);
      const response = await fetch(`/api/orders/${orderId}/report`, { method: "POST", body });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error || "沒有送出");
        return;
      }
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "網路連線失敗，請再試一次");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mt-6 min-w-0 overflow-hidden text-left">
      <h2 className="font-serif-tc text-lg font-bold text-ink">付款</h2>
      <p className="mt-1 text-xs leading-relaxed break-words text-stone">請支付 {hkd(total)}。轉帳時在備註填上訂單編號。</p>
      {hasMethod ? (
        <div className="mt-4 grid min-w-0 gap-3 md:grid-cols-2">
          {fpsId ? (
            <div className="min-w-0 overflow-hidden rounded-3xl bg-sand p-4">
              <p className="text-xs font-semibold tracking-wider text-sage-ink">轉數快 FPS</p>
              <dl className="mt-3 space-y-3 text-sm">
                <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                  <dt className="shrink-0 text-pebble">識別碼</dt>
                  <dd className="min-w-0 break-all font-semibold sm:text-right">
                    {fpsId}{" "}
                    <button type="button" className="text-xs text-sage-ink underline" onClick={() => copy("識別碼", fpsId)}>
                      複製
                    </button>
                  </dd>
                </div>
                {fpsName ? (
                  <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                    <dt className="shrink-0 text-pebble">收款人</dt>
                    <dd className="min-w-0 break-words font-semibold sm:text-right">{fpsName}</dd>
                  </div>
                ) : null}
                <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                  <dt className="shrink-0 text-pebble">金額</dt>
                  <dd className="font-semibold sm:text-right">{hkd(total)}</dd>
                </div>
                <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                  <dt className="shrink-0 text-pebble">訂單編號</dt>
                  <dd className="min-w-0 font-semibold sm:text-right">
                    <span className="break-all">{orderId}</span>{" "}
                    <button type="button" className="text-xs text-sage-ink underline" onClick={() => copy("編號", orderId)}>
                      複製
                    </button>
                  </dd>
                </div>
              </dl>
            </div>
          ) : null}
          {alipaySrc ? (
            <div className="min-w-0 overflow-hidden rounded-3xl bg-sand p-4">
              <p className="text-xs font-semibold tracking-wider text-sage-ink">支付寶 AlipayHK</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={alipaySrc} alt="支付寶收款碼" className="mt-3 w-full max-w-full rounded-2xl bg-white object-contain" />
              <p className="mt-2 text-sm font-semibold">金額 {hkd(total)}</p>
            </div>
          ) : null}
        </div>
      ) : (
        <p className="mt-3 text-sm text-danger">店家設定收款資料中</p>
      )}
      {copied ? <p className="mt-3 text-xs text-mist">已複製{copied}</p> : null}
      {paymentReported ? <p className="mt-3 text-xs text-sage-ink">已通知店家核對入帳</p> : null}
      {receiptSrc ? (
        <p className="mt-3 text-xs text-stone">
          已上傳收據。
          <a href={receiptSrc} target="_blank" rel="noreferrer" className="ml-1 underline">
            查看
          </a>
        </p>
      ) : null}
      {canReport && hasMethod ? (
        <form onSubmit={report} className="mt-4 space-y-2">
          <label className="block text-sm">
            {receiptSrc ? "重新上傳付款收據（會覆蓋上一張）" : "上傳付款收據（限 1 張 JPG、PNG 或 WEBP）"}
            <input name="receipt" type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-xs" required />
          </label>
          <button type="submit" disabled={pending} className="w-full rounded-2xl bg-sage py-3 text-sm font-semibold text-white disabled:bg-mute">
            {pending ? "送出中…" : receiptSrc ? "覆蓋收據並再次回報" : "上傳收據並回報已付款"}
          </button>
        </form>
      ) : null}
      {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
    </section>
  );
}
