"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function MemberLogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        try {
          await fetch("/api/member/logout", { method: "POST" });
        } catch {
          // 連線失敗仍離開會員畫面。
        } finally {
          router.push("/account/login");
          router.refresh();
          setPending(false);
        }
      }}
      className="rounded-full border border-hem px-3.5 py-1.5 text-xs font-semibold text-cocoa hover:border-taupe"
    >
      {pending ? "登出中…" : "登出"}
    </button>
  );
}
