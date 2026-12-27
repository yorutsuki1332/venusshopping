const LIMIT = 500 * 1024;

export async function compressImageToReceiptLimit(file: File, outputName = "image.jpg") {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("只接受 JPG、PNG 或 WEBP");
  }
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / bitmap.width);
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("無法處理這張圖片");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  for (const quality of [0.85, 0.7, 0.55, 0.4, 0.3]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= LIMIT) return new File([blob], outputName, { type: "image/jpeg" });
  }
  throw new Error("圖片仍然超過 500KB，請改用較小的檔案");
}