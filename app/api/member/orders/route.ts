import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { currentMember } from "@/lib/member-session";

export async function GET() {
  const member = await currentMember();
  if (!member) {
    return NextResponse.json({ error: "請先登入會員" }, { status: 401 });
  }

  const db = await readDb();
  const orders = db.orders
    .filter((order) => order.memberId === member.id)
    .map((order) => ({
      id: order.id,
      total: order.total,
      status: order.status,
      paymentReported: order.paymentReported,
      createdAt: order.createdAt,
      items: order.items.map((item) => ({
        title: item.title,
        spec: item.spec,
        qty: item.qty,
        unitPrice: item.unitPrice,
      })),
    }));

  return NextResponse.json({ orders });
}
