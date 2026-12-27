"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const CONFIRM =
  "確定要永久刪除這筆訂單嗎？\n\n此動作無法復原，訂單資料、付款收據與所有留言圖片都會一併移除。";

export function DeleteOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (!window.confirm(CONFIRM)) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, { method: "DELETE" });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error || "沒有刪除");
        return;
      }
      router.refresh();
    } catch {
      setError("網路連線失敗，請再試一次");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => void remove()}
        className="rounded-full border border-danger/40 px-3 py-1.5 text-xs font-semibold text-danger disabled:opacity-60"
      >
        {pending ? "刪除中…" : "刪除訂單"}
      </button>
      {error ? <p className="mt-1 text-xs text-danger">{error}</p> : null}
    </div>
  );
}