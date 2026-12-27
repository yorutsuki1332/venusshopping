import { ContactLines } from "@/components/shop/ContactLines";
import { readDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const { settings } = await readDb();
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-5 py-10">
      <h1 className="font-serif-tc text-3xl font-bold text-ink">私隱政策 Privacy Policy</h1>
      <p className="text-sm text-mist">最後更新日期：2026年12月12日</p>
      <p className="text-sm leading-relaxed">
        女神又shopping（Venus shopping，以下簡稱「我們」）重視你的私隱。本政策說明我們如何收集、使用、保存和保護你的個人資料。使用本網站 venusshopping.vercel.app 或向我們訂購產品，即表示你同意本政策的內容。
      </p>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-semibold text-ink">1. 我們收集的個人資料</h2>
        <p>當你瀏覽網站、落單、付款或聯絡我們時，我們可能會收集以下資料：</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>姓名</li>
          <li>電話號碼及 WhatsApp 號碼</li>
          <li>電郵地址（如有提供）</li>
          <li>送貨資料，例如屋苑、座數及座頭交收資料</li>
          <li>訂單內容、購買紀錄及查詢內容</li>
          <li>付款證明或轉數快交易紀錄（我們不會收集或保存你的銀行登入資料）</li>
          <li>網站使用資料，例如瀏覽紀錄、裝置及瀏覽器資料、IP 地址，以及 cookies 所收集的資料</li>
        </ul>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-semibold text-ink">2. 使用個人資料的目的</h2>
        <p>我們使用你的個人資料作以下用途：</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>處理訂單、付款確認、訂貨、送貨及交收安排</li>
          <li>回覆你的查詢及提供客戶服務</li>
          <li>通知你訂單、到貨、截單及送貨的最新消息</li>
          <li>管理會員帳戶及訂單紀錄（如適用）</li>
          <li>改善網站、產品和服務質素</li>
          <li>在你同意的情況下，向你發送新產品、團購及優惠資訊；你可隨時要求停止接收</li>
          <li>遵守法律及監管要求</li>
        </ul>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-semibold text-ink">3. 資料分享</h2>
        <p>我們不會出售你的個人資料。</p>
        <p>
          在有需要時，我們可能會將最少所需的資料提供予協助營運的第三方，例如網站寄存服務供應商、付款或銀行服務、送貨或物流服務供應商，以及你用來聯絡我們的通訊平台（例如 WhatsApp、Facebook 及 Instagram）。該等第三方會按其自身的私隱政策處理資料。
        </p>
        <p>如法律要求，或為保障我們、客戶或公眾的權利及安全，我們亦可能需要披露相關資料。</p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-semibold text-ink">4. Cookies</h2>
        <p>
          本網站可能使用 cookies 及類似技術，以記住你的偏好、維持登入狀態、統計瀏覽情況及改善網站體驗。你可以在瀏覽器設定中管理或停用 cookies，但部分網站功能可能因此受影響。
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-semibold text-ink">5. 資料保存及保安</h2>
        <p>我們只會在達成收集目的所需的期間內保存個人資料，其後會刪除或以不記名方式處理，法律要求保存的紀錄除外。</p>
        <p>我們會採取合理的技術及管理措施保護你的資料，避免未經授權的查閱、披露、更改或遺失。但互聯網傳輸並非完全安全，我們不能保證資料在傳輸過程中絕對不受干擾。</p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-semibold text-ink">6. 你的權利</h2>
        <p>根據香港《個人資料（私隱）條例》，你有權：</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>查閱我們保存的你的個人資料</li>
          <li>要求更正不準確的個人資料</li>
          <li>要求停止使用你的資料作直接促銷用途</li>
        </ul>
        <p>如需行使上述權利，請透過以下方式聯絡我們。我們可能會先核實你的身份，並在合理時間內回覆。</p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-semibold text-ink">7. 兒童私隱</h2>
        <p>本網站及產品並非以兒童為對象。未成年人士應在家長或監護人同意及陪同下使用本網站及落單。</p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-semibold text-ink">8. 第三方連結</h2>
        <p>本網站可能載有前往第三方網站或社交平台的連結。該等網站的私隱做法不受本政策規管，建議你查閱其私隱政策。</p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-semibold text-ink">9. 政策更新</h2>
        <p>我們可能會不時更新本政策，更新版本會在本頁公布，並註明最後更新日期。建議你定期查閱。</p>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold text-ink">10. 聯絡我們</h2>
        <p className="text-sm">女神又shopping｜Venus shopping</p>
        <ContactLines whatsappNumber={settings.whatsappNumber} contactEmail={settings.contactEmail} />
      </section>
    </main>
  );
}
