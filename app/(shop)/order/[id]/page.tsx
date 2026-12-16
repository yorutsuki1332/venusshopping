import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderPayment } from "@/components/shop/OrderPayment";
import { readDb } from "@/lib/db";
import { mediaSrc } from "@/lib/media";
import { defaultDelivery } from "@/lib/order-flow";
import { formatHongKong, hkd } from "@/lib/pricing";
import type { OrderStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "pending", label: "已生成" },
  { status: "paid", label: "已付款" },
  { status: "arrived", label: "已到貨" },
  { status: "completed", label: "已完成" },
];

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await readDb();
  const order = db.orders.find((item) => item.id === id);
  if (!order) notFound();

  const current = STEPS.findIndex((step) => step.status === order.status);
  const delivery = order.delivery ?? defaultDelivery();
  const digits = db.settings.whatsappNumber.replace(/\D/g, "");
  const whatsapp = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(`你好，我想查詢訂單 #${order.id}`)}`
    : "";

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-5 py-10">
      <section className="rounded-hero border border-line bg-paper p-6 shadow-card">
        <p className="text-xs font-semibold tracking-wider text-sage">ORDER INFO</p>
        <h1 className="font-serif-tc mt-2 text-2xl font-bold text-ink">訂單 {order.id}</h1>
        <p className="mt-2 text-xs text-dust">{formatHongKong(order.createdAt)} 香港時間</p>
        <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {STEPS.map((step, index) => (
            <li
              key={step.status}
              className={`rounded-2xl px-2 py-2 text-center text-caption font-semibold ${
                index <= current ? "bg-sage text-white" : "bg-sand text-pebble"
              }`}
            >
              {step.label}
            </li>
          ))}
        </ol>
        <ul className="mt-6 space-y-2 text-sm">
          {order.items.map((item, index) => (
            <li key={`${item.productId}-${index}`} className="flex justify-between gap-3 border-b border-seam py-2">
              <span>
                {item.title}
                <span className="block text-xs text-pebble">
                  {item.spec} × {item.qty}
                </span>
              </span>
              <span>{hkd(item.unitPrice * item.qty)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xl font-bold">{hkd(order.total)}</p>
        {order.remark ? <p className="mt-3 text-sm text-mist">備註：{order.remark}</p> : null}
      </section>

      <section className="rounded-3xl border border-line bg-paper p-6">
        <p className="text-xs font-semibold tracking-wider text-sage">CUSTOMER INFO</p>
        <h2 className="font-serif-tc mt-1 text-lg font-bold text-ink">顧客</h2>
        <p className="mt-3 text-sm">{order.name}</p>
        <p className="mt-1 text-sm text-mist">{order.phone}</p>
        {order.email ? <p className="mt-1 text-sm text-mist">{order.email}</p> : null}
      </section>

      <section className="rounded-3xl border border-line bg-paper p-6">
        <p className="text-xs font-semibold tracking-wider text-sage">DELIVERY INFO</p>
        <h2 className="font-serif-tc mt-1 text-lg font-bold text-ink">交收</h2>
        <p className="mt-3 text-sm">
          {delivery.isHangLaiGarden ? "恆麗園住客免費送貨到座頭" : "其他屋苑／大廈交收"}
        </p>
        <p className="mt-1 text-sm text-mist">{delivery.estateOrBuilding}</p>
        {delivery.blockAndFloor ? <p className="mt-1 text-sm text-mist">{delivery.blockAndFloor}</p> : null}
        {delivery.deliveryNote ? <p className="mt-1 text-sm text-mist">{delivery.deliveryNote}</p> : null}
      </section>

      <section className="rounded-3xl border border-line bg-paper p-6">
        <p className="text-xs font-semibold tracking-wider text-sage">PAYMENT INFO</p>
        <OrderPayment
          orderId={order.id}
          total={order.total}
          fpsId={db.settings.fpsId}
          fpsName={db.settings.fpsName}
          alipaySrc={mediaSrc(db.settings.alipayQrMediaId)}
          status={order.status}
          paymentReported={order.paymentReported}
          receiptSrc={mediaSrc(order.receiptMediaId)}
        />
      </section>

      <div className="flex flex-wrap items-center justify-center gap-4 pb-6 text-sm text-sage-ink">
        {whatsapp ? (
          <a href={whatsapp} target="_blank" rel="noreferrer" className="rounded-2xl bg-sage px-4 py-3 text-sm font-semibold text-white">
            對訂單有疑問？WhatsApp 聯絡店家
          </a>
        ) : null}
        <Link href="/" className="underline">
          回到選物團
        </Link>
        {order.memberId ? (
          <Link href="/account" className="underline">
            查看會員訂單
          </Link>
        ) : (
          <Link href="/account/login?next=/account" className="underline">
            登入會員查看紀錄
          </Link>
        )}
      </div>
    </main>
  );
}
