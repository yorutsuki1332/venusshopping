import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { deleteImageBytes, withDb } from "@/lib/db";

export async function DELETE(request: Request) {
  const body = (await request.json().catch(() => null)) as { ids?: unknown } | null;
  const ids = Array.isArray(body?.ids) ? body.ids.filter((item): item is string => typeof item === "string") : [];
  if (!ids.length) return NextResponse.json({ error: "請選擇要刪除的商品" }, { status: 400 });

  const imageUrls = await withDb((db) => {
    const remove = new Set(ids);
    const urls = db.products.filter((product) => remove.has(product.id)).flatMap((product) => product.images);
    db.products = db.products.filter((product) => !remove.has(product.id));
    return urls;
  });

  const fileIds = imageUrls.flatMap((url) => {
    const match = url.match(/^\/api\/media\/([a-z0-9-]+)$/i);
    return match?.[1] ? [match[1]] : [];
  });
  await deleteImageBytes(fileIds);

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  return NextResponse.json({ ok: true, removed: ids.length });
}
