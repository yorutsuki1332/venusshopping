"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { hkd } from "@/lib/pricing";
import { useCart } from "@/components/shop/CartProvider";

type MemberMe = {
  id: string;
  phone: string;
  name: string;
  contact: string;
} | null;

export default function CheckoutPage() {
  const router = useRouter();
  const { lines, total, clear } = useCart();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail] = useState("");
  const [remark, setRemark] = useState("");
  const [isHangLaiGarden, setIsHangLaiGarden] = useState(true);
  const [estateOrBuilding, setEstateOrBuilding] = useState("恆麗園");
  const [blockAndFloor, setBlockAndFloor] = useState("");
  const [deliveryNote, setDeliveryNote] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [member, setMember] = useState<MemberMe>(null);
  const [memberReady, setMemberReady] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/member/me")
      .then((response) => response.json())
      .then((data: { member?: MemberMe }) => {
        if (!alive) return;
        const current = data.member ?? null;
        setMember(current);
        if (current) {
          setName(current.name);
          setPhone(current.phone);
          setContact(current.contact || "");
        }
        setMemberReady(true);
      })
      .catch(() => {
        if (alive) setMemberReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          contact,
          email,
          remark,
          delivery: { isHangLaiGarden, estateOrBuilding, blockAndFloor, deliveryNote },
          items: lines.map((line) => ({ productId: line.productId, spec: line.spec, qty: line.qty })),
        }),
      });
      const data = (await response.json()) as { id?: string; error?: string };
      if (!response.ok || !data.id) {
        setError(data.error || "登記沒有成功");
        return;
      }
      clear();
      router.push(`/order/${data.id}`);
    } catch {
      setError("網路連線失敗，請再試一次");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto grid max-w-5xl gap-6 px-5 py-8 md:grid-cols-5">
      <form onSubmit={submit} className="space-y-4 rounded-3xl border border-line bg-paper p-6 md:col-span-3">
        <h1 className="font-serif-tc text-2xl font-bold text-ink">跟團登記</h1>
        <p className="text-xs leading-relaxed text-stone">
          送出後會看到店家已設定的收款方式、金額和訂單編號。
        </p>
        {memberReady ? (
          member ? (
            <p className="rounded-2xl bg-sand px-3 py-2 text-xs text-soil">
              已登入 {member.name}，這筆單會寫入會員訂單紀錄。
              <Link href="/account" className="ml-1 underline">
                查看帳號
              </Link>
            </p>
          ) : (
            <p className="rounded-2xl bg-sand px-3 py-2 text-xs text-soil">
              訪客也可下單。
              <Link href="/account/login?next=/checkout" className="ml-1 underline">
                請先會員登入後再送出
              </Link>
              ，訂單會進會員中心。
            </p>
          )
        ) : null}
        <label className="block text-sm">
          姓名
          <input value={name} onChange={(event) => setName(event.target.value)} className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" required />
        </label>
        <label className="block text-sm">
          手機
          <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="91234567" className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" required />
        </label>
        <label className="block text-sm">
          WhatsApp / LINE（選填）
          <input value={contact} onChange={(event) => setContact(event.target.value)} className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" />
        </label>
        <label className="block text-sm">
          電郵（選填，用來接收訂單通知）
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" />
        </label>
        <label className="block text-sm">
          訂單備註（選填，最多 300 字）
          <textarea value={remark} maxLength={300} onChange={(event) => setRemark(event.target.value)} rows={3} className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" />
        </label>
        <fieldset className="space-y-3 rounded-2xl border border-hem bg-white p-4">
          <legend className="px-1 text-sm font-semibold">交收</legend>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={isHangLaiGarden}
              onChange={(event) => {
                const checked = event.target.checked;
                setIsHangLaiGarden(checked);
                if (checked && !estateOrBuilding.trim()) setEstateOrBuilding("恆麗園");
              }}
            />
            <span>恆麗園住客免費送貨到座頭</span>
          </label>
          <label className="block text-sm">
            屋苑／大廈{isHangLaiGarden ? "（可補充）" : ""}
            <input value={estateOrBuilding} onChange={(event) => setEstateOrBuilding(event.target.value)} className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" required={!isHangLaiGarden} />
          </label>
          <label className="block text-sm">
            座數／樓層（選填）
            <input value={blockAndFloor} onChange={(event) => setBlockAndFloor(event.target.value)} className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" />
          </label>
          <label className="block text-sm">
            座頭交收備註（選填）
            <textarea value={deliveryNote} onChange={(event) => setDeliveryNote(event.target.value)} rows={2} className="mt-1 w-full rounded-2xl border border-hem bg-white px-3 py-2.5" />
          </label>
        </fieldset>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <button
          type="submit"
          disabled={pending || lines.length === 0}
          className="w-full rounded-2xl bg-sage py-3 text-sm font-semibold text-white disabled:bg-mute"
        >
          {pending ? "送出中…" : "送出並查看付款資料"}
        </button>
      </form>
      <aside className="rounded-3xl bg-sand p-5 md:col-span-2">
        <h2 className="font-serif-tc text-lg font-bold">本次跟團</h2>
        {lines.length === 0 ? (
          <p className="mt-4 text-sm text-stone">
            清單是空的。<Link href="/" className="underline">回去挑選品</Link>
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {lines.map((line) => (
              <li key={line.key} className="text-sm">
                <p className="font-semibold">{line.title}</p>
                <p className="text-xs text-mist">
                  {line.spec} × {line.qty} ・ {hkd(line.unitPrice * line.qty)}
                </p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-5 text-xl font-bold">{hkd(total)}</p>
      </aside>
    </main>
  );
}
