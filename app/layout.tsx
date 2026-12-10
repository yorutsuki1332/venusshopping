import type { Metadata } from "next";
import { CartProvider } from "@/components/shop/CartProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "女神又shopping ・ Venus shopping",
  description: "女神又shopping（Venus shopping）質感選物團購。店家確認 WhatsApp 商品後才正式上架。",
  icons: {
    icon: "/logo-mark.jpg",
    apple: "/logo-mark.jpg",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-Hant">
      <body className="antialiased selection:bg-blush selection:text-ink">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
