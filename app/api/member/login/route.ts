import { NextResponse } from "next/server";
import { newId, withDb } from "@/lib/db";
import { MEMBER_COOKIE, memberCookieOptions, memberToken } from "@/lib/member-session";
import type { Member } from "@/lib/types";

function phoneOk(phone: string) {
  return /^09\d{8}$/.test(phone) || /^\+?\d{8,15}$/.test(phone);
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    phone?: string;
    name?: string;
    contact?: string;
  } | null;

  const phone = body?.phone?.trim() ?? "";
  const name = body?.name?.trim() ?? "";
  const contact = body?.contact?.trim() ?? "";

  if (!phoneOk(phone)) {
    return NextResponse.json({ error: "請填寫可聯絡的手機號碼" }, { status: 400 });
  }
  if (name.length < 2) {
    return NextResponse.json({ error: "請填寫姓名" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const member = await withDb((db) => {
    const existing = db.members.find((item) => item.phone === phone);
    if (existing) {
      existing.name = name;
      if (contact) existing.contact = contact;
      existing.lastLoginAt = now;
      return existing;
    }
    const created: Member = {
      id: newId("m"),
      phone,
      name,
      contact,
      createdAt: now,
      lastLoginAt: now,
    };
    db.members.unshift(created);
    return created;
  });

  const response = NextResponse.json({
    ok: true,
    member: { id: member.id, phone: member.phone, name: member.name, contact: member.contact },
  });
  response.cookies.set(MEMBER_COOKIE, memberToken(member.id), memberCookieOptions());
  return response;
}
