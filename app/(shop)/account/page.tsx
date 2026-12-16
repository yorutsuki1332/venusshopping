import Link from "next/link";
import { redirect } from "next/navigation";
import { MemberLogoutButton } from "@/components/shop/MemberLogoutButton";
import { readDb } from "@/lib/db";
import { currentMember } from "@/lib/member-session";
import { formatTaipei, hkd } from "@/lib/pricing";
import type { Order } from "@/lib/types";

export const dynamic = "force-dynamic";

function statusLabel(order: Order) {
  if (order.status === "completed") return "已完成";
  if (order.status === "arrived") return "已到貨";
  if (order.status === "paid") return "已付款";
  if (order.paymentReported) return "已回報轉帳";
  return "待付款";
}

export default async function AccountPage() {
  const member = await currentMember();
  if (!member) redirect("/account/login?next=/account");

  const db = await readDb();
  const orders = db.orders.filter((order) => order.memberId === member.id);

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-5 py-10">
      <section className="rounded-3xl border border-line bg-paper p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wider text-sage">MEMBER</p>
            <h1 className="font-serif-tc mt-1 text-2xl font-bold text-ink">{member.name}</h1>
            <p className="mt-1 text-sm text-mist">
              {member.phone}
              {member.contact ? ` ・ ${member.contact}` : ""}
            </p>
          </div>
          <MemberLogoutButton />
        </div>
        <p className="mt-4 text-xs text-stone">
          假登入階段：同手機再次登入會回到同一帳號。登入後下的單會出現在下方。
        </p>
      </section>

      <section className="rounded-3xl border border-line bg-paper p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-serif-tc text-xl font-bold text-ink">我的跟團訂單</h2>
          <Link href="/" className="text-xs text-sage-ink underline">
            繼續選物
          </Link>
        </div>

        {orders.length === 0 ? (
          <p className="mt-8 text-center text-sm text-dust">
            還沒有綁定到這個帳號的訂單。
            <Link href="/checkout" className="ml-1 underline">
              去跟團登記
            </Link>
          </p>
        ) : (
          <ul className="mt-5 space-y-3">
            {orders.map((order) => (
              <li key={order.id} className="rounded-2xl border border-seam bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link href={`/order/${order.id}`} className="text-sm font-semibold text-ink underline">
                      {order.id}
                    </Link>
                    <p className="mt-1 text-xs text-pebble">{formatTaipei(order.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-bark">{hkd(order.total)}</p>
                    <p className="mt-0.5 text-xs text-mist">{statusLabel(order)}</p>
                  </div>
                </div>
                <ul className="mt-3 space-y-1 text-xs text-stone">
                  {order.items.map((item, index) => (
                    <li key={`${order.id}-${index}`}>
                      {item.title} ・ {item.spec} × {item.qty}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
