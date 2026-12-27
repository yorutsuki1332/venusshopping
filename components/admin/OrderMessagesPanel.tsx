"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageImageThumb } from "@/components/shop/MessageImageThumb";
import { compressImageToReceiptLimit } from "@/components/shop/compress-image";
import { mediaSrc } from "@/lib/media-src";
import { ORDER_MESSAGE_MAX, formatOrderMessageTime } from "@/lib/order-messages";
import type { OrderMessage, OrderStatus } from "@/lib/types";

export function OrderMessagesPanel({
  orderId,
  status,
  messages,
  hasUnread,
}: {
  orderId: string;
  status: OrderStatus;
  messages: OrderMessage[];
  messagesSyncKey: string;
  hasUnread: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [pending, setPending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const readSent = useRef(false);

  const locked = status === "completed";
  const atLimit = messages.length >= ORDER_MESSAGE_MAX;
  const canCompose = !locked && !atLimit;

  function pickImage(picked: File | null) {
    if (preview) URL.revokeObjectURL(preview);
    setFile(picked);
    setPreview(picked ? URL.createObjectURL(picked) : "");
  }

  useEffect(() => {
    if (!open) {
      readSent.current = false;
      return;
    }
    if (!hasUnread || readSent.current) return;
    readSent.current = true;
    void fetch(`/api/admin/orders/${orderId}/messages/read`, { method: "POST" })
      .then(() => router.refresh())
      .catch(() => {
        readSent.current = false;
      });
  }, [open, hasUnread, orderId, router]);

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
      const response = await fetch(`/api/admin/orders/${orderId}/messages`, { method: "POST", body });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error || "沒有送出");
        return;
      }
      setText("");
      pickImage(null);
      router.refresh();
    } catch {
      setError("網路連線失敗，請再試一次");
    } finally {
      setPending(false);
    }
  }

  const count = messages.length;

  return (
    <div className="mt-3 border-t border-seam pt-3">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full flex-wrap items-center gap-2 text-left text-sm font-semibold text-sage-ink"
      >
        <span>訂單留言 ({count})</span>
        {hasUnread ? (
          <span className="rounded-full bg-danger px-2 py-0.5 text-caption font-bold text-white">新留言</span>
        ) : null}
        <span className="ml-auto text-caption font-normal text-pebble">{open ? "收合" : "展開"}</span>
      </button>

      {open ? (
        <div className="mt-3 space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void refresh()}
              disabled={refreshing || pending}
              className="rounded-full bg-sand px-3 py-1 text-caption font-semibold text-cocoa disabled:opacity-60"
            >
              {refreshing ? "整理中…" : "重新整理留言"}
            </button>
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto overflow-x-hidden rounded-2xl bg-cream p-3">
            {messages.length === 0 ? (
              <p className="text-xs text-pebble">尚無留言。</p>
            ) : (
              messages.map((message) => {
                const fromShop = message.sender === "admin";
                const imageSrc = mediaSrc(message.imageMediaId);
                return (
                  <div key={message.id} className={`flex ${fromShop ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[min(100%,18rem)] rounded-2xl px-3 py-2 text-xs ${
                        fromShop ? "bg-sage text-white" : "bg-white text-ink"
                      }`}
                    >
                      <p className={`font-semibold ${fromShop ? "text-white/80" : "text-sage-ink"}`}>
                        {fromShop ? "店家" : "顧客"}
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
            <p className="text-xs text-mist">訂單已完成，留言區已關閉</p>
          ) : atLimit ? (
            <p className="text-xs text-danger">此訂單留言數已達上限，請直接聯絡店家</p>
          ) : (
            <form onSubmit={(event) => void send(event)} className="space-y-2">
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                maxLength={500}
                rows={2}
                placeholder="回覆顧客…"
                className="block w-full max-w-full resize-y rounded-2xl border border-seam bg-white px-3 py-2 text-sm"
              />
              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer rounded-full bg-sand px-3 py-1 text-caption font-semibold text-cocoa">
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
                      <img src={preview} alt="" className="h-8 w-8 rounded-lg object-cover" />
                    ) : null}
                    <span className="truncate">{file.name}</span>
                    <button type="button" onClick={() => pickImage(null)} className="text-sage-ink underline">
                      取消
                    </button>
                  </span>
                ) : null}
              </div>
              <button
                type="submit"
                disabled={pending}
                className="rounded-2xl bg-sage px-4 py-2 text-xs font-semibold text-white disabled:bg-mute"
              >
                {pending ? "送出中…" : "回覆留言"}
              </button>
            </form>
          )}
          {error ? <p className="text-xs text-danger">{error}</p> : null}
        </div>
      ) : null}
    </div>
  );
}