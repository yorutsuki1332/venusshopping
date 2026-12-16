import { ContactLines } from "@/components/shop/ContactLines";
import { readDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const { settings } = await readDb();
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-5 py-10">
      <h1 className="font-serif-tc text-3xl font-bold text-ink">關於我們</h1>
      <section className="space-y-3 text-sm leading-relaxed">
        <h2 className="font-serif-tc text-xl font-bold text-ink">女神又shopping｜Venus shopping</h2>
        <p>女神又shopping 是一間為你搜羅全球好物的網上選物店。</p>
        <p>
          我們相信，買東西不只是買一件產品，而是為自己和家人挑選一份安心、一份精緻，和一點生活中的小確幸。所以我們走遍不同地方，為你帶來韓國美妝、日本食品、台灣手信、歐洲家居、香氛蠟燭、零食、護膚品和日常用品，全球好物，乜都有得買。
        </p>
        <p>每一件上架的產品，我們都會先核對名稱、規格、價錢和相片，確認清楚才正式推出，讓你買得放心、揀得開心。</p>
      </section>
      <section className="space-y-2 rounded-3xl bg-sand p-5 text-sm leading-relaxed">
        <h2 className="font-serif-tc text-xl font-bold text-ink">恆麗園住客專享</h2>
        <p>只要光顧我們，恆麗園住客買一件都免費送貨到座頭，唔使湊夠金額，方便又貼心。</p>
      </section>
      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-semibold text-ink">點樣訂購？</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>在網站、Facebook 或 Instagram 揀選心水產品</li>
          <li>按產品頁指示落單，並以轉數快付款</li>
          <li>我們確認收款後會安排訂貨及送貨；恆麗園住客可免費送到座頭</li>
        </ol>
        <p>部分產品屬團購或預訂貨品，截單日期和預計到貨時間會在產品頁列明，請在落單前留意。</p>
      </section>
      <section className="space-y-2">
        <h2 className="font-semibold text-ink">聯絡我們</h2>
        <ContactLines whatsappNumber={settings.whatsappNumber} contactEmail={settings.contactEmail} />
      </section>
      <p className="text-sm leading-relaxed">多謝你支持女神又shopping。願你每一次購物，都買到心頭好，活出女神般的精緻生活。</p>
    </main>
  );
}
