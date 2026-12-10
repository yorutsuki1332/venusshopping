export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-5 py-10">
      <h1 className="font-serif-tc text-3xl font-bold text-ink">私隱政策</h1>
      <p className="text-sm leading-relaxed text-mist">
        女神又shopping（Venus shopping）預訂團購只為處理團購訂單，以及把 WhatsApp 收到的商品訊息放進店家後台待上架。
      </p>
      <section className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-semibold text-ink">我們保存的資料</h2>
        <p>訂單會保存姓名、電話、聯絡方式和備註。WhatsApp 訊息會保存寄件人號碼、訊息內容，以及你一併傳來的商品圖片。</p>
        <p>轉數快付款由你在銀行或轉數快完成。這個網站不保存銀行密碼或信用卡資料。</p>
      </section>
      <section id="delete" className="space-y-2 text-sm leading-relaxed">
        <h2 className="font-semibold text-ink">刪除資料</h2>
        <p>
          若要刪除訂單或 WhatsApp 訊息中的個人資料，請用你下單時的電話號碼聯絡店家，並註明要刪除的訂單或訊息。店家會從後台移除對應紀錄。
        </p>
      </section>
    </main>
  );
}
