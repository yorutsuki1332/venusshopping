"use client";

import Link from "next/link";
import { giftPromoEnabled, hkd } from "@/lib/pricing";
import { useCart } from "./CartProvider";

export function ShopChrome({
  brand,
  brandEnglish,
  giftThreshold,
  giftLabel,
  children,
}: {
  brand: string;
  brandEnglish: string;
  giftThreshold: number;
  giftLabel: string;
  children: React.ReactNode;
}) {
  const { lines, count, total, drawerOpen, openDrawer, closeDrawer, removeLine } = useCart();
  const promo = giftPromoEnabled(giftThreshold, giftLabel);
  const remain = Math.max(0, giftThreshold - total);
  const trimmedLabel = giftLabel.trim();
  const giftText = !promo
    ? ""
    : total >= giftThreshold
      ? `已達${trimmedLabel}`
      : remain > 0 && total > 0
        ? `再湊 ${hkd(remain)}，${trimmedLabel}`
        : trimmedLabel;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-hem bg-foam/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-3">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-mark.jpg"
              alt=""
              className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-hem sm:h-11 sm:w-11"
            />
            <span className="min-w-0 flex flex-col leading-tight">
              <span className="truncate text-sm font-bold tracking-wide text-cocoa sm:text-base">{brand}</span>
              <span className="truncate text-caption tracking-[0.12em] text-rose">{brandEnglish}</span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/account"
              className="rounded-full bg-sage px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sage-deep"
            >
              會員中心
            </Link>
            <button
              type="button"
              onClick={openDrawer}
              className="relative rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              跟團清單
              <span className="ml-1.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose px-1 text-micro">
                {count}
              </span>
            </button>
          </div>
        </div>
      </header>
      {children}
      <footer className="border-t border-hem px-5 py-8 text-center text-xs text-pebble">
        <p>{brand} ・ {brandEnglish} ・ 全球好物代購・恆麗園住客專享免費送貨到座頭</p>
        <p className="mt-2 flex justify-center gap-4">
          <Link href="/about" className="underline">關於我們</Link>
          <Link href="/privacy" className="underline">私隱政策</Link>
        </p>
      </footer>

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={closeDrawer}>
          <aside
            className="flex h-full w-full max-w-md flex-col bg-paper shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-seam px-5 py-4">
              <h2 className="font-serif-tc text-lg font-bold">我的跟團清單</h2>
              <button type="button" onClick={closeDrawer} className="text-sm text-stone">
                關閉
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {lines.length === 0 ? (
                <p className="py-16 text-center text-sm text-dust">目前還沒有跟團商品。</p>
              ) : (
                lines.map((line) => (
                  <div key={line.key} className="flex gap-3 rounded-2xl border border-line bg-white p-3">
                    {line.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={line.image} alt="" className="h-16 w-16 rounded-xl object-cover" />
                    ) : (
                      <div className="h-16 w-16 rounded-xl bg-sand" />
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-bold text-ink">{line.title}</h3>
                      <p className="mt-0.5 text-caption text-stone">規格：{line.spec}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-xs font-bold text-cocoa">
                          {hkd(line.unitPrice)} × {line.qty}
                        </span>
                        <button type="button" onClick={() => removeLine(line.key)} className="text-caption text-dust underline">
                          移除
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="border-t border-seam px-5 py-4">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-sm text-mist">預訂合計</span>
                <span className="text-xl font-bold">{hkd(total)}</span>
              </div>
              {giftText ? <p className="mb-3 text-caption text-sage">{giftText}</p> : null}
              <Link
                href="/checkout"
                onClick={closeDrawer}
                className={`block rounded-2xl py-3 text-center text-sm font-semibold text-white ${
                  lines.length ? "bg-sage hover:bg-sage-deep" : "pointer-events-none bg-mute"
                }`}
              >
                前往跟團登記
              </Link>
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
