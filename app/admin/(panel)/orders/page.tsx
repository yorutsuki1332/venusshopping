import { AdminOrdersBoard } from "@/components/admin/AdminOrdersBoard";
import { readDb } from "@/lib/db";
import { mediaSrc } from "@/lib/media";
import { arrivedNotice, defaultDelivery, deliverySummary } from "@/lib/order-flow";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const orders = (await readDb()).orders.map((order) => ({
    ...order,
    receiptSrc: mediaSrc(order.receiptMediaId),
    deliveryText: deliverySummary(order.delivery ?? defaultDelivery()),
    notice: arrivedNotice(order),
  }));

  return (
    <main className="space-y-4">
      <h1 className="font-serif-tc text-3xl font-bold text-ink">跟團訂單</h1>
      <p className="text-sm text-mist">顧客上傳收據後，核對入帳再把狀態改為已付款。到貨時可複製通知文案，貼到 WhatsApp。</p>
      <AdminOrdersBoard orders={orders} />
    </main>
  );
}