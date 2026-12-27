import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderMessages } from "@/components/shop/OrderMessages";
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
  const messages = order.messages ?? [];
  const messagesSyncKey = messages.map((message) => message.id).join(",") || "empty";

  return (
    <main className="mx-auto max-w-3xl space-y-4 overflow-x-hidden px-4 py-8 sm:px-5 sm:py-10">
      <section className="min-w-0 overflow-hidden rounded-hero border border-line bg-paper p-4 shadow-card sm:p-6">
        <p className="text-xs font-semibold tracking-wider text-sage">ORDER INFO</p>
        <h1 className="font-serif-tc mt-2 break-all text-xl font-bold text-ink sm:text-2xl">訂單 {order.id}</h1>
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
            <li key={`${item.productId}-${index}`} className="flex min-w-0 items-start justify-between gap-3 border-b border-seam py-2">
              <span className="min-w-0 break-words">
                {item.title}
                <span className="block break-words text-xs text-pebble">
                  {item.spec} × {item.qty}
                </span>
              </span>
              <span className="shrink-0 whitespace-nowrap">{hkd(item.unitPrice * item.qty)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xl font-bold">{hkd(order.total)}</p>
        {order.remark ? <p className="mt-3 break-words text-sm text-mist">備註：{order.remark}</p> : null}
      </section>

      <section className="min-w-0 overflow-hidden rounded-3xl border border-line bg-paper p-4 sm:p-6">
        <p className="text-xs font-semibold tracking-wider text-sage">CUSTOMER INFO</p>
        <h2 className="font-serif-tc mt-1 text-lg font-bold text-ink">顧客</h2>
        <p className="mt-3 break-words text-sm">{order.name}</p>
        <p className="mt-1 break-all text-sm text-mist">{order.phone}</p>
        {order.email ? <p className="mt-1 break-all text-sm text-mist">{order.email}</p> : null}
      </section>

      <section className="min-w-0 overflow-hidden rounded-3xl border border-line bg-paper p-4 sm:p-6">
        <p className="text-xs font-semibold tracking-wider text-sage">DELIVERY INFO</p>
        <h2 className="font-serif-tc mt-1 text-lg font-bold text-ink">交收</h2>
        <p className="mt-3 break-words text-sm">
          {delivery.isHangLaiGarden ? "恆麗園住客免費送貨到座頭" : "其他屋苑／大廈交收"}
        </p>
        <p className="mt-1 break-words text-sm text-mist">{delivery.estateOrBuilding}</p>
        {delivery.blockAndFloor ? <p className="mt-1 break-words text-sm text-mist">{delivery.blockAndFloor}</p> : null}
        {delivery.deliveryNote ? <p className="mt-1 break-words text-sm text-mist">{delivery.deliveryNote}</p> : null}
      </section>

      <section className="min-w-0 overflow-hidden rounded-3xl border border-line bg-paper p-4 sm:p-6">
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

      <OrderMessages
        key={`${messagesSyncKey}:${messages.length}`}
        orderId={order.id}
        status={order.status}
        messages={messages}
        messagesSyncKey={`${messagesSyncKey}:${messages.length}`}
      />

      <div className="flex min-w-0 flex-wrap items-center justify-center gap-3 overflow-hidden pb-6 text-sm text-sage-ink sm:gap-4">
        {whatsapp ? (
          <a
            href={whatsapp}
            target="_blank"
            rel="noreferrer"
            className="max-w-full rounded-2xl bg-sage px-4 py-3 text-center text-sm font-semibold break-words text-white"
          >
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