import { compressImageToReceiptLimit } from "./compress-image";

export async function compressReceipt(file: File) {
  return compressImageToReceiptLimit(file, "receipt.jpg");
}
