"use client";

import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const detail = error.digest || error.message;
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center bg-cream px-6 text-center text-bark">
      <h1 className="font-serif-tc text-2xl font-bold text-ink">載入時發生問題</h1>
      <p className="mt-3 text-sm text-mist">請再試一次，或回到首頁繼續選物。</p>
      {detail ? <p className="mt-2 text-caption text-pebble">{detail}</p> : null}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => reset()} className="rounded-2xl bg-sage px-5 py-3 text-sm font-semibold text-white">
          再試一次
        </button>
        <Link href="/" className="rounded-2xl border border-hem bg-white px-5 py-3 text-sm font-semibold">
          回到選物團
        </Link>
      </div>
    </main>
  );
}