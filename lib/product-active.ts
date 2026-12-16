import type { Product } from "./types";

export function isProductActive(product: Product, now = new Date()) {
  if (product.status !== "published") return false;
  if (!product.deadlineAt) return true;
  const deadline = new Date(product.deadlineAt);
  if (Number.isNaN(deadline.getTime())) return true;
  return deadline > now;
}

export function isDeadlinePassed(product: Pick<Product, "deadlineAt">, now = new Date()) {
  if (!product.deadlineAt) return false;
  const deadline = new Date(product.deadlineAt);
  if (Number.isNaN(deadline.getTime())) return false;
  return deadline <= now;
}
