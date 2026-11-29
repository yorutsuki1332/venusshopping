import { NextResponse } from "next/server";
import { shopStoreKind } from "@/lib/db";
import { ingestWhatsAppPayload, signaturesMatch } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  const expected = process.env.WHATSAPP_VERIFY_TOKEN ?? "";
  if (!expected) {
    return NextResponse.json({ error: "尚未設定 WHATSAPP_VERIFY_TOKEN" }, { status: 503 });
  }
  if (mode === "subscribe" && token === expected && challenge) {
    return new NextResponse(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new NextResponse("forbidden", { status: 403 });
}

export async function POST(request: Request) {
  const secret = process.env.WHATSAPP_APP_SECRET ?? "";
  if (!secret) {
    return NextResponse.json({ error: "尚未設定 WHATSAPP_APP_SECRET" }, { status: 503 });
  }
  const raw = await request.text();
  if (!signaturesMatch(raw, request.headers.get("x-hub-signature-256"), secret)) {
    return NextResponse.json({ error: "簽名不符" }, { status: 401 });
  }
  const payload = JSON.parse(raw) as Parameters<typeof ingestWhatsAppPayload>[0];
  const store = shopStoreKind();
  if (process.env.VERCEL && store === "file") {
    console.log(JSON.stringify({ store, error: "missing POSTGRES_URL" }));
    return NextResponse.json({ error: "尚未設定 POSTGRES_URL" }, { status: 503 });
  }
  const result = await ingestWhatsAppPayload(payload);
  console.log(JSON.stringify({ store, ...result }));
  return NextResponse.json({ ok: true, ...result });
}
