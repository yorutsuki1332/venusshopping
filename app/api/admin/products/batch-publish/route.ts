import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { withDb } from "@/lib/db";
import { isDeadlinePassed } from "@/lib/product-active";
import { publishProblems } from "@/lib/product-input";

const BATCH_LIMIT = 50;

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { ids?: unknown } | null;
  if (!Array.isArray(body?.ids)) {
    return NextResponse.json({ error: "請提供要上架的商品" }, { status: 400 });
  }

  const ids = [...new Set(body.ids.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean))];
  if (!ids.length) {
    return NextResponse.json({ error: "請選擇要上架的商品" }, { status: 400 });
  }
  if (ids.length > BATCH_LIMIT) {
    return NextResponse.json({ error: `一次最多上架 ${BATCH_LIMIT} 件商品` }, { status: 400 });
  }

  const result = await withDb((db) => {
    const publishedIds: string[] = [];
    const alreadyPublishedIds: string[] = [];
    const skipped: { id: string; title?: string; reason: string }[] = [];
    const now = new Date().toISOString();

    for (const id of ids) {
      const product = db.products.find((item) => item.id === id);
      if (!product) {
        skipped.push({ id, reason: "找不到商品" });
        continue;
      }
      if (product.status === "published") {
        alreadyPublishedIds.push(id);
        continue;
      }
      const problems = publishProblems(product);
      if (problems.length) {
        skipped.push({ id, title: product.title, reason: problems.join("；") });
        continue;
      }
      if (isDeadlinePassed(product)) {
        skipped.push({ id, title: product.title, reason: "已過截止時間，不能上架" });
        continue;
      }
      product.status = "published";
      product.publishedAt = now;
      product.updatedAt = now;
      publishedIds.push(id);
    }

    return { publishedIds, alreadyPublishedIds, skipped };
  });

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  for (const id of result.publishedIds) {
    revalidatePath(`/product/${id}`);
  }
  return NextResponse.json(result);
}