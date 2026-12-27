import Link from "next/link";
import { HeroCarousel } from "@/components/shop/HeroCarousel";
import { LookbookSection } from "@/components/shop/LookbookSection";
import { readDb } from "@/lib/db";
import { isProductActive } from "@/lib/product-active";
import { giftPromoEnabled } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await readDb();
  const products = db.products.filter((product) => isProductActive(product));

  return (
    <main>
      <section className="mx-auto max-w-5xl px-5 pt-7 pb-4">
        <div className="grid items-center gap-8 rounded-hero bg-sand p-6 shadow-card sm:p-9 md:grid-cols-12">
          <div className="space-y-4 md:col-span-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.jpg"
              alt={`${db.settings.brand} ・ ${db.settings.brandEnglish}`}
              className="h-24 w-auto object-contain sm:h-28"
            />
            <p className="text-caption font-semibold tracking-[0.16em] text-rose uppercase">
              {db.settings.brandEnglish}
            </p>
            <h1 className="font-serif-tc text-2xl leading-snug font-bold text-ink sm:text-3xl">
              {db.settings.heroTitle}
            </h1>
            <p className="text-sm leading-relaxed text-mist">{db.settings.heroSubtitle}</p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/account/login"
                className="rounded-2xl bg-sage px-4 py-2.5 text-xs font-semibold text-white hover:bg-sage-deep"
              >
                會員登入／訂單紀錄
              </Link>
              <Link
                href="#lookbook"
                className="rounded-2xl border border-hem bg-white px-4 py-2.5 text-xs font-semibold text-cocoa"
              >
                看本期選品
              </Link>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {db.settings.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-white/80 px-3 py-1 text-xs text-clay">
                  {tag}
                </span>
              ))}
            </div>
          </div>
          <div className="md:col-span-6">
            <div className="rounded-3xl bg-white p-2.5 shadow-md">
              <HeroCarousel alt={`${db.settings.brand} 選物主視覺`} />
            </div>
          </div>
        </div>
      </section>

      <section id="lookbook" className="mx-auto max-w-5xl px-5 py-8">
        <div className="mx-auto mb-8 max-w-md text-center">
          <h2 className="font-serif-tc text-2xl font-bold text-ink">團購選品清單</h2>
          {giftPromoEnabled(db.settings.giftThreshold, db.settings.giftLabel) ? (
            <p className="mt-1.5 text-xs text-stone">{db.settings.giftLabel.trim()}</p>
          ) : null}
        </div>
        {products.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-shell bg-paper px-6 py-16 text-center text-sm text-stone">
            本期選品還在店家後台確認，正式上架後就會出現在這裡。
          </div>
        ) : (
          <LookbookSection products={products} />
        )}
      </section>

      <section id="guide" className="mx-auto grid max-w-5xl gap-4 px-5 pb-12 md:grid-cols-3">
        {[
          ["01 收件", "WhatsApp 的圖片與文字先在伺服器整理成待上架，不會直接出現在前台。"],
          ["02 確認", "店家核對品名、階梯價、規格與實品照，確認無誤才按正式上架。"],
          ["03 跟團", "你現在看到的都是已上架商品。下單後請依訂單頁的轉數快或支付寶付款，店家確認入帳才安排出貨。"],
        ].map(([title, body]) => (
          <div key={title} className="rounded-3xl border border-line bg-paper p-5">
            <h3 className="font-serif-tc text-base font-bold text-ink">{title}</h3>
            <p className="mt-2 text-xs leading-relaxed text-mist">{body}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
