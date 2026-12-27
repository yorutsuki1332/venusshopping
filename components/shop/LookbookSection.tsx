"use client";

import { useMemo, useState } from "react";
import type { Product } from "@/lib/types";
import { Lookbook } from "./Lookbook";

function matchesProduct(product: Product, query: string) {
  const haystack = [product.title, product.subtitle, product.description, product.brand, ...product.specs]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

export function LookbookSection({ products }: { products: Product[] }) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const filtered = useMemo(
    () => (normalized ? products.filter((product) => matchesProduct(product, normalized)) : products),
    [normalized, products],
  );

  return (
    <div className="space-y-6">
      <div className="mx-auto flex max-w-md items-center gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">搜尋商品</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜尋商品名稱、規格或描述"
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
        <div className="rounded-3xl border border-dashed border-shell bg-paper px-6 py-12 text-center text-sm text-stone">
          找不到符合「{query.trim()}」的商品，試試其他關鍵字。
        </div>
      ) : (
        <Lookbook products={filtered} />
      )}
    </div>
  );
}