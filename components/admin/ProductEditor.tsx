"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deadlineFromInput, deadlineInputValue } from "@/lib/deadline";
import { isDeadlinePassed } from "@/lib/product-active";
import type { Product, Tier } from "@/lib/types";
import { formatHongKong } from "@/lib/pricing";

type Editable = {
  brand: string;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  quote: string;
  cutoff: string;
  arrival: string;
  origPrice: string;
  specs: string;
  tiers: Tier[];
  deadlineLocal: string;
};

function toEditable(product: Product): Editable {
  return {
    brand: product.brand,
    title: product.title,
    subtitle: product.subtitle,
    description: product.description,
    badge: product.badge,
    quote: product.quote,
    cutoff: product.cutoff,
    arrival: product.arrival,
    origPrice: String(product.origPrice || ""),
    specs: product.specs.join("、"),
    tiers: product.tiers.length ? product.tiers : [{ min: 1, label: "1 件團購價", price: 0 }],
    deadlineLocal: deadlineInputValue(product.deadlineAt),
  };
}

export function ProductEditor({ product }: { product: Product }) {
  const router = useRouter();
  const [form, setForm] = useState<Editable>(() => toEditable(product));
  const [images, setImages] = useState(product.images);
  const [pickedImages, setPickedImages] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  function payload() {
    return {
      brand: form.brand,
      title: form.title,
      subtitle: form.subtitle,
      description: form.description,
      badge: form.badge,
      quote: form.quote,
      cutoff: form.cutoff,
      arrival: form.arrival,
      origPrice: Number(form.origPrice) || 0,
      specs: form.specs.split(/[、,，]/).map((item) => item.trim()).filter(Boolean),
      tiers: form.tiers,
      deadlineAt: deadlineFromInput(form.deadlineLocal),
    };
  }

  async function send(url: string, method = "POST") {
    setPending(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: method === "POST" && url.endsWith("/unpublish") ? undefined : JSON.stringify(payload()),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error || "沒有儲存成功");
        return false;
      }
      router.refresh();
      return true;
    } catch {
      setError("網路連線失敗，請再試一次");
      return false;
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <form
        className="space-y-4 rounded-3xl border border-line bg-paper p-5"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-serif-tc text-2xl font-bold text-ink">審核商品</h1>
          <span className="flex flex-wrap gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${product.status === "published" ? "bg-sage/20 text-moss" : "bg-wheat text-bronze"}`}>
              {product.status === "published" ? "已上架" : "待上架"}
            </span>
            {product.status === "published" && isDeadlinePassed(product) ? (
              <span className="rounded-full bg-wheat px-3 py-1 text-xs font-semibold text-bronze">已截止（自動下架）</span>
            ) : null}
          </span>
        </div>
        <Field label="品牌" value={form.brand} onChange={(brand) => setForm({ ...form, brand })} />
        <Field label="商品名稱" value={form.title} onChange={(title) => setForm({ ...form, title })} />
        <label className="block text-sm">
          說明
          <textarea value={form.subtitle} onChange={(event) => setForm({ ...form, subtitle: event.target.value })} rows={3} className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="徽章文字" value={form.badge} onChange={(badge) => setForm({ ...form, badge })} />
          <Field label="原價（HK$）" value={form.origPrice} onChange={(origPrice) => setForm({ ...form, origPrice })} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="截單日" value={form.cutoff} onChange={(cutoff) => setForm({ ...form, cutoff })} />
          <Field label="到貨" value={form.arrival} onChange={(arrival) => setForm({ ...form, arrival })} />
        </div>
        <label className="block text-sm">
          截止時間（香港時間，留空則不下架）
          <span className="mt-1 flex gap-2">
            <input
              type="datetime-local"
              value={form.deadlineLocal}
              onChange={(event) => setForm({ ...form, deadlineLocal: event.target.value })}
              className="w-full rounded-2xl border border-hem bg-white px-3 py-2.5"
            />
            <button type="button" className="shrink-0 rounded-2xl bg-sand px-3 text-xs font-semibold" onClick={() => setForm({ ...form, deadlineLocal: "" })}>
              清除截止時間
            </button>
          </span>
        </label>
        <label className="block text-sm">
          團購說明
          <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={8} className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" />
        </label>
        <Field label="開箱短評" value={form.quote} onChange={(quote) => setForm({ ...form, quote })} />
        <Field label="規格（用頓號分開）" value={form.specs} onChange={(specs) => setForm({ ...form, specs })} />

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm">階梯價（HK$）</p>
            <button
              type="button"
              className="text-xs text-sage-ink"
              onClick={() => setForm({ ...form, tiers: [...form.tiers, { min: form.tiers.length + 1, label: "優惠", price: 0 }] })}
            >
              加一階
            </button>
          </div>
          {form.tiers.map((tier, index) => (
            <div key={index} className="grid grid-cols-[72px_1fr_96px_auto] gap-2">
              <input
                type="number"
                min={1}
                value={tier.min}
                onChange={(event) => {
                  const tiers = [...form.tiers];
                  tiers[index] = { ...tier, min: Number(event.target.value) };
                  setForm({ ...form, tiers });
                }}
                className="rounded-xl border border-hem bg-white px-2 py-2 text-sm"
              />
              <input
                value={tier.label}
                onChange={(event) => {
                  const tiers = [...form.tiers];
                  tiers[index] = { ...tier, label: event.target.value };
                  setForm({ ...form, tiers });
                }}
                className="rounded-xl border border-hem bg-white px-2 py-2 text-sm"
              />
              <input
                type="number"
                min={0}
                value={tier.price}
                onChange={(event) => {
                  const tiers = [...form.tiers];
                  tiers[index] = { ...tier, price: Number(event.target.value) };
                  setForm({ ...form, tiers });
                }}
                className="rounded-xl border border-hem bg-white px-2 py-2 text-sm"
              />
              <button
                type="button"
                className="text-xs text-dust"
                onClick={() => setForm({ ...form, tiers: form.tiers.filter((_, item) => item !== index) })}
              >
                移除
              </button>
            </div>
          ))}
        </div>

        {error ? <p className="text-sm text-danger">{error}</p> : null}
        {message ? <p className="text-sm text-sage-ink">{message}</p> : null}

        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            disabled={pending}
            className="rounded-2xl bg-sand px-4 py-3 text-sm font-semibold"
            onClick={async () => {
              const ok = await send(`/api/admin/products/${product.id}`, "PUT");
              if (ok) setMessage("已儲存，仍維持目前狀態");
            }}
          >
            只儲存
          </button>
          {product.status === "pending" ? (
            <button
              type="button"
              disabled={pending}
              className="rounded-2xl bg-sage px-4 py-3 text-sm font-semibold text-white"
              onClick={async () => {
                const ok = await send(`/api/admin/products/${product.id}/publish`);
                if (ok) setMessage("已正式上架，顧客現在可以跟團");
              }}
            >
              確認無誤，正式上架
            </button>
          ) : (
            <button
              type="button"
              disabled={pending}
              className="rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white"
              onClick={async () => {
                const ok = await send(`/api/admin/products/${product.id}/unpublish`);
                if (ok) setMessage("已退回待上架，前台不再顯示");
              }}
            >
              退回待上架
            </button>
          )}
        </div>
      </form>

      <aside className="space-y-4">
        <section className="rounded-3xl border border-line bg-white p-4">
          <div className="mt-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold">商品圖片</h2>
            <button
              type="button"
              disabled={!pickedImages.length || pending}
              className="text-xs font-semibold text-danger disabled:opacity-40"
              onClick={async () => {
                if (!window.confirm(`刪除所選的 ${pickedImages.length} 張圖片？`)) return;
                setPending(true);
                setError("");
                try {
                  const response = await fetch(`/api/admin/products/${product.id}/images`, {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ urls: pickedImages }),
                  });
                  const data = (await response.json().catch(() => ({}))) as { images?: string[]; error?: string };
                  if (!response.ok) {
                    setError(data.error || "沒有刪除圖片");
                    return;
                  }
                  setImages(data.images ?? []);
                  setPickedImages([]);
                  router.refresh();
                } catch {
                  setError("網路連線失敗，請再試一次");
                } finally {
                  setPending(false);
                }
              }}
            >
              刪除所選
            </button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {images.length === 0 ? (
              <p className="col-span-2 text-xs text-pebble">
                還沒有圖片，正式上架前需要至少一張。
                {product.source.imageNote ? ` ${product.source.imageNote}。` : ""}
              </p>
            ) : null}
            {images.map((src) => {
              const picked = pickedImages.includes(src);
              return (
                <button
                  key={src}
                  type="button"
                  className={`relative overflow-hidden rounded-2xl ${picked ? "ring-2 ring-danger" : ""}`}
                  onClick={() =>
                    setPickedImages((current) => (current.includes(src) ? current.filter((item) => item !== src) : [...current, src]))
                  }
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-28 w-full object-cover" />
                  <span className="absolute top-1.5 left-1.5 rounded-full bg-paper/90 px-1.5 py-0.5 text-micro">{picked ? "已選" : "選取"}</span>
                </button>
              );
            })}
          </div>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            className="mt-3 block w-full text-xs"
            onChange={async (event) => {
              const selected = [...(event.target.files ?? [])];
              if (!selected.length) return;
              const body = new FormData();
              selected.forEach((file) => body.append("images", file));
              setPending(true);
              setError("");
              try {
                const response = await fetch(`/api/admin/products/${product.id}/images`, { method: "POST", body });
                const data = (await response.json()) as { images?: string[]; error?: string };
                if (!response.ok) {
                  setError(data.error || "圖片上傳失敗");
                  return;
                }
                setImages(data.images ?? images);
                event.target.value = "";
                router.refresh();
              } catch {
                setError("網路連線失敗，請再試一次");
              } finally {
                setPending(false);
              }
            }}
          />
        </section>
        <section className="rounded-3xl bg-sand p-4">
          <h2 className="text-sm font-bold">原始 WhatsApp 文字</h2>
          <p className="mt-1 text-caption text-stone">
            {product.source.sender} ・ {formatHongKong(product.source.receivedAt)}
          </p>
          <pre className="mt-3 whitespace-pre-wrap rounded-2xl bg-paper p-3 text-xs leading-relaxed text-bark">
            {product.source.text || "這筆是預設上架商品，沒有原始訊息。"}
          </pre>
        </section>
      </aside>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block text-sm">
      {label}
      <input value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" />
    </label>
  );
}
