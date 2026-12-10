import { NextResponse } from "next/server";
import { currentMember } from "@/lib/member-session";

export async function GET() {
  const member = await currentMember();
  if (!member) {
    return NextResponse.json({ member: null });
  }
  return NextResponse.json({
    member: {
      id: member.id,
      phone: member.phone,
      name: member.name,
      contact: member.contact,
    },
  });
}
