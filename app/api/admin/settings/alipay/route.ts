import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { withDb } from "@/lib/db";
import { deleteStoredMedia, saveImageFile } from "@/lib/media";

function refresh() {
  revalidatePath("/");
  revalidatePath("/admin/settings");
}

export async function POST(request: Request) {
  const form = await request.formData();
  const file = form.get("image");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "請選擇支付寶收款碼" }, { status: 400 });
  }

  let url = "";
  try {
    url = await saveImageFile(file);
  } catch (error) {
    const message = error instanceof Error ? error.message : "圖片無法儲存";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const previous = await withDb((db) => {
    const old = db.settings.alipayQrMediaId;
    db.settings.alipayQrMediaId = url;
    return old;
  });
  if (previous && previous !== url) await deleteStoredMedia(previous);
  refresh();
  return NextResponse.json({ ok: true, alipayQrMediaId: url });
}

export async function DELETE() {
  const previous = await withDb((db) => {
    const old = db.settings.alipayQrMediaId;
    db.settings.alipayQrMediaId = null;
    return old;
  });
  await deleteStoredMedia(previous);
  refresh();
  return NextResponse.json({ ok: true });
}
