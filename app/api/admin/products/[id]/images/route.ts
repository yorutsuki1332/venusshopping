import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { deleteImageBytes, withDb } from "@/lib/db";
import { saveImageFiles } from "@/lib/media";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  const { id } = await context.params;
  const form = await request.formData();
  const files = form
    .getAll("images")
    .filter((item): item is File => item instanceof File && item.size > 0);
  if (!files.length) {
    return NextResponse.json({ error: "請選擇圖片" }, { status: 400 });
  }
  if (files.length > 8) {
    return NextResponse.json({ error: "一次最多 8 張圖片" }, { status: 400 });
  }

  let urls: string[] = [];
  try {
    urls = await saveImageFiles(files);
  } catch (error) {
    const message = error instanceof Error ? error.message : "圖片無法儲存";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const product = await withDb((db) => {
    const current = db.products.find((item) => item.id === id);
    if (!current) return null;
    current.images.push(...urls);
    current.updatedAt = new Date().toISOString();
    return current;
  });

  if (!product) return NextResponse.json({ error: "找不到商品" }, { status: 404 });
  revalidatePath("/");
  revalidatePath(`/admin/products/${id}`);
  return NextResponse.json({ ok: true, images: product.images });
}

export async function DELETE(request: Request, context: Context) {
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { urls?: unknown } | null;
  const urls = Array.isArray(body?.urls) ? body.urls.filter((item): item is string => typeof item === "string") : [];
  if (!urls.length) return NextResponse.json({ error: "請選擇要刪除的圖片" }, { status: 400 });

  const product = await withDb((db) => {
    const current = db.products.find((item) => item.id === id);
    if (!current) return null;
    const remove = new Set(urls);
    current.images = current.images.filter((src) => !remove.has(src));
    current.updatedAt = new Date().toISOString();
    return current;
  });
  if (!product) return NextResponse.json({ error: "找不到商品" }, { status: 404 });

  const fileIds = urls.flatMap((url) => {
    const match = url.match(/^\/api\/media\/([a-z0-9-]+)$/i);
    return match?.[1] ? [match[1]] : [];
  });
  await deleteImageBytes(fileIds);

  revalidatePath("/");
  revalidatePath(`/admin/products/${id}`);
  revalidatePath(`/product/${id}`);
  return NextResponse.json({ ok: true, images: product.images });
}
