import type { Delivery, Order, OrderStatus } from "./types";

export const ORDER_STATUSES: OrderStatus[] = ["pending", "paid", "arrived", "completed"];

export function defaultDelivery(): Delivery {
  return {
    isHangLaiGarden: true,
    estateOrBuilding: "恆麗園",
    blockAndFloor: "",
    deliveryNote: "",
  };
}

export function syncLegacyPayment(order: Order) {
  order.paymentMethod = "fps";
  order.paymentStatus = order.status === "pending" ? (order.paymentReported ? "reported" : "unpaid") : "paid";
}

export function applyOrderStatus(order: Order, next: OrderStatus) {
  const now = new Date().toISOString();
  order.status = next;
  if (next === "pending") {
    order.paidAt = null;
    order.arrivedAt = null;
    order.completedAt = null;
  } else if (next === "paid") {
    order.paidAt ||= now;
    order.arrivedAt = null;
    order.completedAt = null;
  } else if (next === "arrived") {
    order.arrivedAt ||= now;
    order.completedAt = null;
  } else {
    order.completedAt ||= now;
  }
  syncLegacyPayment(order);
}

export function deliverySummary(delivery: Delivery) {
  const place = delivery.isHangLaiGarden ? "恆麗園住客免費送貨到座頭" : delivery.estateOrBuilding;
  const lines = [`交收：${place}`];
  if (delivery.blockAndFloor) lines.push(`座數／樓層：${delivery.blockAndFloor}`);
  if (delivery.deliveryNote) lines.push(`座頭備註：${delivery.deliveryNote}`);
  return lines.join("\n");
}

export function arrivedNotice(order: Order) {
  return [`你好，訂單 #${order.id} 的貨品已到貨。`, deliverySummary(order.delivery), "請回覆方便收貨的時間。"].join("\n");
}
