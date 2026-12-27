"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function SettingsForm({
  fpsId,
  fpsName,
  whatsappNumber,
  contactEmail,
  giftThreshold,
  giftLabel,
  heroTitle,
  heroSubtitle,
  tagsText,
  alipaySrc,
}: {
  fpsId: string;
  fpsName: string;
  whatsappNumber: string;
  contactEmail: string;
  giftThreshold: number;
  giftLabel: string;
  heroTitle: string;
  heroSubtitle: string;
  tagsText: string;
  alipaySrc: string;
}) {
  const router = useRouter();
  const [id, setId] = useState(fpsId);
  const [name, setName] = useState(fpsName);
  const [whatsapp, setWhatsapp] = useState(whatsappNumber);
  const [email, setEmail] = useState(contactEmail);
  const [threshold, setThreshold] = useState(String(giftThreshold));
  const [label, setLabel] = useState(giftLabel);
  const [headline, setHeadline] = useState(heroTitle);
  const [subtitle, setSubtitle] = useState(heroSubtitle);
  const [tags, setTags] = useState(tagsText);
  const [qr, setQr] = useState(alipaySrc);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fpsId: id,
          fpsName: name,
          whatsappNumber: whatsapp,
          contactEmail: email,
          giftThreshold: threshold.trim() === "" ? 0 : Number(threshold),
          giftLabel: label.trim(),
          heroTitle: headline,
          heroSubtitle: subtitle,
          tagsInput: tags,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error || "沒有儲存");
        return;
      }
      setMessage("已儲存。未填的項目不會出現在前台。");
      router.refresh();
    } catch {
      setError("網路連線失敗，請再試一次");
    } finally {
      setPending(false);
    }
  }

  async function uploadQr(file: File) {
    setPending(true);
    setError("");
    setMessage("");
    try {
      const body = new FormData();
      body.set("image", file);
      const response = await fetch("/api/admin/settings/alipay", { method: "POST", body });
      const data = (await response.json().catch(() => ({}))) as { error?: string; alipayQrMediaId?: string };
      if (!response.ok || !data.alipayQrMediaId) {
        setError(data.error || "沒有上傳");
        return;
      }
      setQr(data.alipayQrMediaId);
      setMessage("已更新支付寶收款碼。");
      router.refresh();
    } catch {
      setError("網路連線失敗，請再試一次");
    } finally {
      setPending(false);
    }
  }

  async function removeQr() {
    setPending(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/settings/alipay", { method: "DELETE" });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error || "沒有刪除");
        return;
      }
      setQr("");
      setMessage("已移除支付寶收款碼。");
      router.refresh();
    } catch {
      setError("網路連線失敗，請再試一次");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={save} className="space-y-6 rounded-3xl border border-line bg-paper p-5 lg:col-span-2">
        <div className="space-y-4">
          <h2 className="font-serif-tc text-xl font-bold">首頁 Hero</h2>
          <p className="text-xs leading-relaxed text-stone">主視覺圖片為站台內建輪播；此區僅編輯左側文案與 Hashtag。</p>
          <label className="block text-sm">
            首頁主標題
            <input
              value={headline}
              onChange={(event) => setHeadline(event.target.value)}
              className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5"
            />
          </label>
          <label className="block text-sm">
            首頁副標題
            <textarea
              value={subtitle}
              onChange={(event) => setSubtitle(event.target.value)}
              rows={4}
              className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5"
            />
          </label>
          <label className="block text-sm">
            Hashtags（逗號或換行分隔）
            <textarea
              value={tags}
              onChange={(event) => setTags(event.target.value)}
              rows={3}
              className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5 font-mono text-xs"
            />
          </label>
        </div>
        <div className="space-y-4 border-t border-line pt-6">
        <h2 className="font-serif-tc text-xl font-bold">收款與聯絡</h2>
        <label className="block text-sm">
          轉數快識別碼
          <input value={id} onChange={(event) => setId(event.target.value)} className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" />
        </label>
        <label className="block text-sm">
          轉數快收款人
          <input value={name} onChange={(event) => setName(event.target.value)} className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" />
        </label>
        <label className="block text-sm">
          WhatsApp 號碼（含區號，只留數字）
          <input value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" />
        </label>
        <label className="block text-sm">
          聯絡電郵
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" />
        </label>
        <label className="block text-sm">
          贈品門檻（HK$，0 表示不計算差額）
          <input type="number" min={0} value={threshold} onChange={(event) => setThreshold(event.target.value)} className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" />
        </label>
        <label className="block text-sm">
          贈品文案（留空則前台不顯示）
          <input value={label} onChange={(event) => setLabel(event.target.value)} className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" />
        </label>
        <p className="text-xs leading-relaxed text-stone">留空的收款方式、WhatsApp 和電郵都不會出現在前台。</p>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        {message ? <p className="text-sm text-sage-ink">{message}</p> : null}
        <button type="submit" disabled={pending} className="rounded-2xl bg-sage px-4 py-3 text-sm font-semibold text-white disabled:bg-mute">
          {pending ? "儲存中…" : "儲存設定"}
        </button>
        </div>
      </form>
      <section className="space-y-3 rounded-3xl border border-line bg-paper p-5">
        <h2 className="font-serif-tc text-xl font-bold">支付寶收款碼</h2>
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt="支付寶收款碼" className="w-full max-w-xs rounded-2xl bg-white object-contain" />
        ) : (
          <p className="text-sm text-pebble">尚未上傳。訂單頁不會顯示支付寶卡片。</p>
        )}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          disabled={pending}
          className="block w-full text-xs"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void uploadQr(file);
          }}
        />
        {qr ? (
          <button type="button" disabled={pending} onClick={() => void removeQr()} className="text-sm text-danger underline">
            刪除收款碼
          </button>
        ) : null}
      </section>
    </div>
  );
}
