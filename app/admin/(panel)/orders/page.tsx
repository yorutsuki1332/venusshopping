import { OrderActions } from "@/components/admin/OrderActions";
import { ReceiptThumb } from "@/components/admin/ReceiptThumb";
import { readDb } from "@/lib/db";
import { mediaSrc } from "@/lib/media";
import { arrivedNotice, defaultDelivery, deliverySummary } from "@/lib/order-flow";
import { formatHongKong, hkd } from "@/lib/pricing";
import type { OrderStatus } from "@/lib/types";

const statusLabel: Record<OrderStatus, string> = {
  pending: "已生成",
  paid: "已付款",
  arrived: "已到貨",
  completed: "已完成",
};

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const orders = (await readDb()).orders;

  return (
    <main className="space-y-4">
      <h1 className="font-serif-tc text-3xl font-bold text-ink">跟團訂單</h1>
      <p className="text-sm text-mist">顧客上傳收據後，核對入帳再把狀態改為已付款。到貨時可複製通知文案，貼到 WhatsApp。</p>
      {orders.length === 0 ? <p className="text-sm text-pebble">還沒有人跟團。</p> : null}
      <ul className="space-y-3">
        {orders.map((order) => {
          const receipt = mediaSrc(order.receiptMediaId);
          return (
            <li key={order.id} className="rounded-3xl border border-line bg-paper p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-bold">{order.name}</h2>
                <span className="text-xs text-pebble">{formatHongKong(order.createdAt)}</span>
              </div>
              <p className="mt-1 text-xs text-mist">
                {order.phone}
                {order.email ? ` ・ ${order.email}` : ""}
                {order.contact ? ` ・ ${order.contact}` : ""}
              </p>
              {order.remark ? <p className="mt-1 text-xs text-stone">備註：{order.remark}</p> : null}
              <p className="mt-2 whitespace-pre-wrap text-xs text-stone">{deliverySummary(order.delivery ?? defaultDelivery())}</p>
              <ul className="mt-3 space-y-1 text-sm">
                {order.items.map((item, index) => (
                  <li key={`${item.productId}-${index}`}>
                    {item.title} ・ {item.spec} × {item.qty} ・ {hkd(item.unitPrice * item.qty)}
                  </li>
                ))}
              </ul>
              <p className="mt-2 font-bold">
                {hkd(order.total)}
                <span className="ml-2 text-xs font-semibold text-sage-ink">
                  {statusLabel[order.status]}
                  {order.status === "pending" && order.paymentReported ? " ・ 已回報轉帳" : ""}
                </span>
              </p>
              <p className="mt-1 break-all text-caption text-pebble">訂單編號 {order.id}</p>
              {order.paidAt ? <p className="mt-1 text-caption text-pebble">確認收款 {formatHongKong(order.paidAt)}</p> : null}
              {order.arrivedAt ? <p className="mt-1 text-caption text-pebble">到貨 {formatHongKong(order.arrivedAt)}</p> : null}
              {order.completedAt ? <p className="mt-1 text-caption text-pebble">完成 {formatHongKong(order.completedAt)}</p> : null}
              {receipt ? <ReceiptThumb src={receipt} /> : null}
              <OrderActions orderId={order.id} status={order.status} notice={arrivedNotice(order)} />
            </li>
          );
        })}
      </ul>
    </main>
  );
}
