import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { withDb } from "@/lib/db";
import { queueOrderEmail, sendOrderArrivedEmail, sendOrderPaidEmail } from "@/lib/email";
import { deleteStoredMedia } from "@/lib/media";
import { applyOrderStatus, ORDER_STATUSES } from "@/lib/order-flow";
import { orderMessageImageUrls } from "@/lib/order-messages";
import type { OrderStatus } from "@/lib/types";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { status?: string } | null;
  const status = body?.status;
  if (!status || !ORDER_STATUSES.includes(status as OrderStatus)) {
    return NextResponse.json({ error: "請選擇訂單狀態" }, { status: 400 });
  }

  const result = await withDb((db) => {
    const order = db.orders.find((item) => item.id === id);
    if (!order) return { error: "找不到這筆跟團", status: 404 as const };
    const previous = order.status;
    applyOrderStatus(order, status as OrderStatus);
    return { order, previous };
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  if (result.order.status === "paid" && result.previous !== "paid") {
    const paid = structuredClone(result.order);
    queueOrderEmail(() => sendOrderPaidEmail(paid));
  }
  if (result.order.status === "arrived" && result.previous !== "arrived") {
    const arrived = structuredClone(result.order);
    queueOrderEmail(() => sendOrderArrivedEmail(arrived));
  }

  revalidatePath(`/order/${id}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, context: Context) {
  const { id } = await context.params;

  const urls = await withDb((db) => {
    const index = db.orders.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const order = db.orders[index];
    const collect = [...orderMessageImageUrls(order)];
    if (order.receiptMediaId) collect.push(order.receiptMediaId);
    db.orders.splice(index, 1);
    return collect;
  });

  if (!urls) {
    return NextResponse.json({ error: "找不到這筆跟團" }, { status: 404 });
  }

  const unique = [...new Set(urls)];
  await Promise.all(unique.map((url) => deleteStoredMedia(url)));

  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  revalidatePath(`/order/${id}`);
  return NextResponse.json({ ok: true });
}
