"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const detail = error.digest || error.message;
  return (
    <html lang="zh-Hant">
      <body className="bg-cream text-bark antialiased">
        <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6 text-center">
          <h1 className="font-serif-tc text-2xl font-bold text-ink">系統暫時無法顯示此頁</h1>
          <p className="mt-3 text-sm leading-relaxed text-mist">
            請稍後再試。若你是店家，請確認 Vercel 已設定 <code className="text-xs">ADMIN_PASSWORD</code> 與{" "}
            <code className="text-xs">AUTH_SECRET</code>。
          </p>
          {detail ? <p className="mt-2 text-caption text-pebble">{detail}</p> : null}
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 rounded-2xl bg-sage px-5 py-3 text-sm font-semibold text-white"
          >
            再試一次
          </button>
        </main>
      </body>
    </html>
  );
}