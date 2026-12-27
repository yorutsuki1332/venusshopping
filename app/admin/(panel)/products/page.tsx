import Link from "next/link";
import { ProductList } from "@/components/admin/ProductList";
import { IngestNotice } from "./ingest-notice";
import { readDb } from "@/lib/db";
import { isDeadlinePassed } from "@/lib/product-active";
import { formatHongKong, hkd, tierFor } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const filter = status === "published" || status === "all" ? status : "pending";
  const products = (await readDb()).products.filter((product) => (filter === "all" ? true : product.status === filter));

  return (
    <main className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-serif-tc text-3xl font-bold text-ink">商品審核</h1>
        <div className="flex gap-2 text-xs font-semibold">
          {[
            ["pending", "待上架"],
            ["published", "已上架"],
            ["all", "全部"],
          ].map(([key, label]) => (
            <Link
              key={key}
              href={`/admin/products?status=${key}`}
              className={`rounded-full px-3 py-1.5 ${filter === key ? "bg-ink text-white" : "bg-sand"}`}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
      <IngestNotice />
      {products.length === 0 ? (
        <p className="text-sm text-pebble">這個狀態目前沒有商品。</p>
      ) : (
        <ProductList
          products={products.map((product) => {
            const price = tierFor(product.tiers, 1)?.price ?? 0;
            return {
              id: product.id,
              brand: product.brand,
              title: product.title,
              status: product.status,
              image: product.images[0] ?? "",
              detail: `${isDeadlinePassed(product) && product.status === "published" ? "已截止（自動下架） ・ " : ""}${product.status === "published" ? "已上架" : "待上架"}${product.images.length === 0 ? " ・ 缺圖" : ""}${product.source.imageNote ? ` ・ ${product.source.imageNote}` : ""} ・ ${price ? hkd(price) : "未定價"} ・ ${formatHongKong(product.updatedAt)}`,
            };
          })}
        />
      )}
    </main>
  );
}
