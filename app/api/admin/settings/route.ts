import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { withDb } from "@/lib/db";

export async function PUT(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    fpsId?: string;
    fpsName?: string;
    whatsappNumber?: string;
    contactEmail?: string;
    giftThreshold?: number;
    giftLabel?: string;
  } | null;
  const fpsId = body?.fpsId?.trim() ?? "";
  const fpsName = body?.fpsName?.trim() ?? "";
  const rawWhatsapp = body?.whatsappNumber?.trim() ?? "";
  const whatsappNumber = rawWhatsapp.replace(/\D/g, "").slice(0, 15);
  const contactEmail = body?.contactEmail?.trim() ?? "";
  const giftLabel = body?.giftLabel?.trim() ?? "";
  const giftThreshold = Math.round(Number(body?.giftThreshold));

  if (fpsId.length > 80 || fpsName.length > 40) {
    return NextResponse.json({ error: "轉數快資料太長" }, { status: 400 });
  }
  if (rawWhatsapp && whatsappNumber.length < 8) {
    return NextResponse.json({ error: "WhatsApp 請填寫含區號的數字" }, { status: 400 });
  }
  if (contactEmail.length > 120 || (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))) {
    return NextResponse.json({ error: "聯絡電郵格式不正確" }, { status: 400 });
  }
  if (!Number.isFinite(giftThreshold) || giftThreshold < 0 || giftThreshold > 1_000_000) {
    return NextResponse.json({ error: "贈品門檻請填 0 或正整數" }, { status: 400 });
  }
  if (giftLabel.length > 80) {
    return NextResponse.json({ error: "贈品文案太長" }, { status: 400 });
  }

  await withDb((db) => {
    db.settings.fpsId = fpsId;
    db.settings.fpsName = fpsName;
    db.settings.whatsappNumber = whatsappNumber;
    db.settings.contactEmail = contactEmail;
    db.settings.giftThreshold = giftThreshold;
    db.settings.giftLabel = giftLabel;
  });

  revalidatePath("/");
  revalidatePath("/checkout");
  revalidatePath("/about");
  revalidatePath("/privacy");
  revalidatePath("/admin/settings");
  return NextResponse.json({ ok: true });
}
