"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export type ProductRow = {
  id: string;
  brand: string;
  title: string;
  status: string;
  image: string;
  detail: string;
};

export function ProductList({ products }: { products: ProductRow[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const allSelected = products.length > 0 && selected.length === products.length;

  function toggle(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  async function removeSelected() {
    if (!selected.length || pending) return;
    if (!window.confirm(`刪除所選的 ${selected.length} 項商品？`)) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/admin/products", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selected }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error || "沒有刪除成功");
        return;
      }
      setSelected([]);
      router.refresh();
    } catch {
      setError("網路連線失敗，請再試一次");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={() => setSelected(allSelected ? [] : products.map((product) => product.id))}
          />
          全選
        </label>
        <button
          type="button"
          disabled={!selected.length || pending}
          className="rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
          onClick={removeSelected}
        >
          刪除所選{selected.length ? `（${selected.length}）` : ""}
        </button>
        {error ? <span className="text-danger">{error}</span> : null}
      </div>
      <ul className="grid gap-3">
        {products.map((product) => (
          <li key={product.id} className="flex items-center gap-3 rounded-3xl border border-line bg-paper p-3">
            <input type="checkbox" checked={selected.includes(product.id)} onChange={() => toggle(product.id)} aria-label={`選取${product.title}`} />
            <Link href={`/admin/products/${product.id}`} className="flex min-w-0 flex-1 gap-4">
              {product.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={product.image} alt="" className="h-20 w-20 rounded-2xl object-cover" />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-sand text-micro text-pebble">無圖</div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-caption font-semibold text-sage">{product.brand}</p>
                <h2 className="truncate font-bold">{product.title}</h2>
                <p className="mt-1 text-xs text-stone">{product.detail}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
