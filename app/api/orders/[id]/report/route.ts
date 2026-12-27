import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { withDb } from "@/lib/db";
import { deleteStoredMedia, saveReceiptFile } from "@/lib/media";
import { syncLegacyPayment } from "@/lib/order-flow";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  const { id } = await context.params;
  let file: File | null = null;
  try {
    const form = await request.formData();
    const incoming = form.get("receipt");
    if (incoming instanceof File && incoming.size > 0) file = incoming;
  } catch {
    return NextResponse.json({ error: "請上傳付款收據" }, { status: 400 });
  }
  if (!file) return NextResponse.json({ error: "請上傳付款收據" }, { status: 400 });

  let url = "";
  try {
    url = await saveReceiptFile(file);
  } catch (error) {
    const message = error instanceof Error ? error.message : "收據無法儲存";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const result = await withDb((db) => {
    const order = db.orders.find((item) => item.id === id);
    if (!order) return { error: "找不到這筆跟團", status: 404 as const };
    // pending 可重複提交：覆蓋 receiptMediaId，並刪除上一張收據檔。
    if (order.status !== "pending") return { error: "這筆訂單已不能再回報付款", status: 400 as const };
    const previous = order.receiptMediaId;
    order.paymentReported = true;
    order.reportedAt = new Date().toISOString();
    order.receiptMediaId = url;
    syncLegacyPayment(order);
    return { previous };
  });

  if ("error" in result) {
    await deleteStoredMedia(url);
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  if (result.previous && result.previous !== url) await deleteStoredMedia(result.previous);

  revalidatePath(`/order/${id}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  return NextResponse.json({ ok: true });
}
