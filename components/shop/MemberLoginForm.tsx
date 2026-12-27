"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function MemberLoginForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [contact, setContact] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/member/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, contact }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error || "登入沒有成功");
        return;
      }
      router.push(nextPath || "/account");
      router.refresh();
    } catch {
      setError("網路連線失敗，請再試一次");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl border border-line bg-paper p-6">
      <div>
        <h1 className="font-serif-tc text-2xl font-bold text-ink">會員登入</h1>
        <p className="mt-2 text-xs leading-relaxed text-stone">
          輸入手機與姓名即可登入會員；同一手機再次登入會回到同一帳號，訂單會集中在會員中心。
        </p>
      </div>
      <label className="block text-sm">
        姓名
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5"
          required
        />
      </label>
      <label className="block text-sm">
        手機
        <input
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="91234567"
          className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5"
          required
        />
      </label>
      <label className="block text-sm">
        WhatsApp / LINE（選填）
        <input
          value={contact}
          onChange={(event) => setContact(event.target.value)}
          className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5"
        />
      </label>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-2xl bg-sage py-3 text-sm font-semibold text-white disabled:bg-mute"
      >
        {pending ? "登入中…" : "進入會員"}
      </button>
    </form>
  );
}
