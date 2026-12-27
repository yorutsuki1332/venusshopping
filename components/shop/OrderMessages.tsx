"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ORDER_MESSAGE_MAX, formatOrderMessageTime } from "@/lib/order-messages";
import { mediaSrc } from "@/lib/media-src";
import type { OrderMessage, OrderStatus } from "@/lib/types";
import { compressImageToReceiptLimit } from "./compress-image";
import { MessageImageThumb } from "./MessageImageThumb";

export function OrderMessages({
  orderId,
  status,
  messages,
}: {
  orderId: string;
  status: OrderStatus;
  messages: OrderMessage[];
  messagesSyncKey: string;
}) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [pending, setPending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const locked = status === "completed";
  const atLimit = messages.length >= ORDER_MESSAGE_MAX;
  const canCompose = !locked && !atLimit;

  function clearImage() {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview("");
  }

  function pickImage(picked: File | null) {
    if (preview) URL.revokeObjectURL(preview);
    setFile(picked);
    setPreview(picked ? URL.createObjectURL(picked) : "");
  }

  async function refresh() {
    setRefreshing(true);
    setError("");
    try {
      router.refresh();
    } finally {
      setRefreshing(false);
    }
  }

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!canCompose) return;
    const trimmed = text.trim();
    if (!trimmed && !file) {
      setError("請輸入文字或選擇圖片");
      return;
    }
    setPending(true);
    setError("");
    try {
      const body = new FormData();
      body.set("text", trimmed);
      if (file) {
        const compressed = await compressImageToReceiptLimit(file, "message.jpg");
        body.set("image", compressed);
      }
      const response = await fetch(`/api/orders/${orderId}/messages`, { method: "POST", body });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error || "沒有送出");
        return;
      }
      setText("");
      clearImage();
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "網路連線失敗，請再試一次");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="min-w-0 overflow-hidden rounded-3xl border border-line bg-paper p-4 sm:p-6">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wider text-sage">ORDER MESSAGES</p>
          <h2 className="font-serif-tc mt-1 break-words text-lg font-bold text-ink">訂單留言（與店家聯絡）</h2>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={refreshing || pending}
          className="rounded-full bg-sand px-3 py-1.5 text-caption font-semibold text-cocoa disabled:opacity-60"
        >
          {refreshing ? "整理中…" : "重新整理留言"}
        </button>
      </div>

      <div className="mt-4 max-h-[min(24rem,50vh)] space-y-3 overflow-y-auto overflow-x-hidden pr-1">
        {messages.length === 0 ? (
          <p className="text-sm text-pebble">還沒有留言，可直接向店家提問。</p>
        ) : (
          messages.map((message) => {
            const mine = message.sender === "customer";
            const imageSrc = mediaSrc(message.imageMediaId);
            return (
              <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[min(100%,20rem)] min-w-0 overflow-hidden rounded-2xl px-3 py-2 text-sm ${
                    mine ? "bg-sage text-white" : "bg-sand text-ink"
                  }`}
                >
                  <p className={`break-words text-caption font-semibold ${mine ? "text-white/80" : "text-sage-ink"}`}>
                    {mine ? "我" : "店家"}
                    <span className="ml-2 font-normal opacity-80">{formatOrderMessageTime(message.createdAt)}</span>
                  </p>
                  {message.text ? <p className="mt-1 break-words whitespace-pre-wrap">{message.text}</p> : null}
                  {imageSrc ? <MessageImageThumb src={imageSrc} alt="留言圖片" /> : null}
                </div>
              </div>
            );
          })
        )}
      </div>

      {locked ? (
        <p className="mt-4 text-sm text-mist">訂單已完成，留言區已關閉</p>
      ) : atLimit ? (
        <p className="mt-4 text-sm text-danger">此訂單留言數已達上限，請直接聯絡店家</p>
      ) : (
        <form onSubmit={(event) => void send(event)} className="mt-4 space-y-2">
          <label className="block text-sm">
            留言
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="輸入想問店家的內容…"
              className="mt-1 block w-full max-w-full resize-y rounded-2xl border border-seam bg-white px-3 py-2 text-sm"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <label className="cursor-pointer rounded-full bg-sand px-3 py-1.5 text-caption font-semibold text-cocoa">
              選擇圖片
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => {
                  pickImage(event.target.files?.[0] ?? null);
                  event.target.value = "";
                }}
              />
            </label>
            {file ? (
              <span className="flex max-w-full items-center gap-2 text-caption text-mist">
                {preview ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={preview} alt="" className="h-10 w-10 rounded-lg object-cover" />
                ) : null}
                <span className="truncate">{file.name}</span>
                <button type="button" onClick={clearImage} className="text-sage-ink underline">
                  取消
                </button>
              </span>
            ) : null}
          </div>
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-2xl bg-sage py-3 text-sm font-semibold text-white disabled:bg-mute"
          >
            {pending ? "送出中…" : "送出留言"}
          </button>
        </form>
      )}
      {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
    </section>
  );
}