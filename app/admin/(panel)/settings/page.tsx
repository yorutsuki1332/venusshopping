import { SettingsForm } from "@/components/admin/SettingsForm";
import { readDb } from "@/lib/db";
import { mediaSrc } from "@/lib/media";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { settings } = await readDb();
  return (
    <main className="space-y-4">
      <h1 className="font-serif-tc text-3xl font-bold text-ink">商店設定</h1>
      <p className="max-w-2xl text-sm leading-relaxed text-mist">
        首頁 Hero 文案、轉數快、支付寶、WhatsApp 和電郵都由這裡讀取。沒有填寫的項目會在前台隱藏。
      </p>
      <SettingsForm
        fpsId={settings.fpsId}
        fpsName={settings.fpsName}
        whatsappNumber={settings.whatsappNumber}
        contactEmail={settings.contactEmail}
        giftThreshold={settings.giftThreshold}
        giftLabel={settings.giftLabel}
        heroTitle={settings.heroTitle}
        heroSubtitle={settings.heroSubtitle}
        tagsText={settings.tags.join("\n")}
        alipaySrc={mediaSrc(settings.alipayQrMediaId)}
      />
    </main>
  );
}
