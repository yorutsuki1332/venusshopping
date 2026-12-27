import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { newOrderId, withDb } from "@/lib/db";
import { queueOrderEmail, sendOrderCreatedEmail } from "@/lib/email";
import { MEMBER_COOKIE, memberIdFromToken } from "@/lib/member-session";
import { isProductActive } from "@/lib/product-active";
import { tierFor } from "@/lib/pricing";
import type { Delivery, Order, OrderItem } from "@/lib/types";

type Incoming = {
  name?: string;
  phone?: string;
  contact?: string;
  email?: string;
  remark?: string;
  delivery?: {
    isHangLaiGarden?: boolean;
    estateOrBuilding?: string;
    blockAndFloor?: string;
    deliveryNote?: string;
  };
  items?: { productId?: string; spec?: string; qty?: number }[];
};

function clean(value: unknown, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Incoming | null;
  const name = clean(body?.name, 40);
  const phone = clean(body?.phone, 20);
  const contact = clean(body?.contact, 80);
  const email = clean(body?.email, 120);
  const remark = clean(body?.remark, 300);
  const incoming = Array.isArray(body?.items) ? body.items : [];

  if (name.length < 2) {
    return NextResponse.json({ error: "請填寫跟團姓名" }, { status: 400 });
  }
  if (!/^09\d{8}$/.test(phone) && !/^\+?\d{8,15}$/.test(phone)) {
    return NextResponse.json({ error: "請填寫可聯絡的手機號碼" }, { status: 400 });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "電郵格式不正確" }, { status: 400 });
  }
  if ((body?.remark ?? "").trim().length > 300) {
    return NextResponse.json({ error: "備註最多 300 字" }, { status: 400 });
  }
  if (!incoming.length) {
    return NextResponse.json({ error: "跟團清單是空的" }, { status: 400 });
  }

  const isHangLaiGarden = body?.delivery?.isHangLaiGarden !== false;
  let estateOrBuilding = clean(body?.delivery?.estateOrBuilding, 80);
  const blockAndFloor = clean(body?.delivery?.blockAndFloor, 80);
  const deliveryNote = clean(body?.delivery?.deliveryNote, 200);
  if (isHangLaiGarden && !estateOrBuilding) estateOrBuilding = "恆麗園";
  if (!isHangLaiGarden && !estateOrBuilding) {
    return NextResponse.json({ error: "請填寫屋苑或大廈" }, { status: 400 });
  }
  const delivery: Delivery = { isHangLaiGarden, estateOrBuilding, blockAndFloor, deliveryNote };

  const jar = await cookies();
  const memberId = memberIdFromToken(jar.get(MEMBER_COOKIE)?.value);

  const result = await withDb((db) => {
    const member = memberId ? db.members.find((item) => item.id === memberId) : null;
    const boundMemberId = member?.id ?? null;

    const resolved: { product: (typeof db.products)[number]; spec: string; qty: number; unitPrice: number }[] = [];
    for (const row of incoming) {
      const qty = Math.max(1, Math.min(99, Math.round(Number(row.qty) || 0)));
      const product = db.products.find((item) => item.id === row.productId && isProductActive(item));
      if (!product) return { error: "有商品已下架、已截止或尚未正式上架，請回清單確認" } as const;
      const tier = tierFor(product.tiers, qty);
      if (!tier) return { error: `「${product.title}」尚未設定價格` } as const;
      resolved.push({
        product,
        spec: product.specs.includes(String(row.spec)) ? String(row.spec) : product.specs[0] ?? "",
        qty,
        unitPrice: tier.price,
      });
    }

    const items: OrderItem[] = resolved.map((row) => {
      row.product.joined += row.qty;
      return {
        productId: row.product.id,
        title: row.product.title,
        spec: row.spec,
        qty: row.qty,
        unitPrice: row.unitPrice,
        image: row.product.images[0] ?? "",
      };
    });

    if (member) {
      member.name = name;
      member.phone = phone;
      if (contact) member.contact = contact;
    }

    const order: Order = {
      id: newOrderId(),
      memberId: boundMemberId,
      name,
      phone,
      contact,
      note: remark,
      email,
      remark,
      items,
      total: items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0),
      paymentMethod: "fps",
      paymentStatus: "unpaid",
      status: "pending",
      paymentReported: false,
      reportedAt: null,
      paidAt: null,
      arrivedAt: null,
      completedAt: null,
      receiptMediaId: null,
      delivery,
      messages: [],
      hasUnreadCustomerMessage: false,
      createdAt: new Date().toISOString(),
    };
    db.orders.unshift(order);
    return { order } as const;
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const origin = new URL(request.url).origin;
  const created = structuredClone(result.order);
  queueOrderEmail(() => sendOrderCreatedEmail(created, origin));

  revalidatePath("/");
  revalidatePath("/account");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/order/${result.order.id}`);
  return NextResponse.json({ ok: true, id: result.order.id });
}
