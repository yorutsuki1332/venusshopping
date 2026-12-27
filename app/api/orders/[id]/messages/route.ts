import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { withDb } from "@/lib/db";
import { appendOrderMessageRecord } from "@/lib/order-message-api";
import { deleteStoredMedia, saveMessageImageFile } from "@/lib/media";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  const { id } = await context.params;
  let text = "";
  let image: File | null = null;
  try {
    const form = await request.formData();
    text = String(form.get("text") ?? "");
    const incoming = form.get("image");
    if (incoming instanceof File && incoming.size > 0) image = incoming;
  } catch {
    return NextResponse.json({ error: "無法讀取留言內容" }, { status: 400 });
  }

  let imageUrl: string | undefined;
  if (image) {
    try {
      imageUrl = await saveMessageImageFile(image);
    } catch (error) {
      const message = error instanceof Error ? error.message : "圖片無法儲存";
      return NextResponse.json({ error: message }, { status: 400 });
    }
  }

  const written = await withDb((db) => {
    const order = db.orders.find((item) => item.id === id);
    if (!order) return { error: "找不到這筆跟團", status: 404 as const };
    const result = appendOrderMessageRecord(order, "customer", text, imageUrl);
    return { result };
  });

  if ("error" in written) {
    if (imageUrl) await deleteStoredMedia(imageUrl);
    return NextResponse.json({ error: written.error }, { status: written.status });
  }

  const { result } = written;
  if ("error" in result) {
    if (imageUrl) await deleteStoredMedia(imageUrl);
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  revalidatePath(`/order/${id}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  return NextResponse.json({
    ok: true,
    message: result.message,
    hasUnreadCustomerMessage: result.hasUnreadCustomerMessage,
  });
}