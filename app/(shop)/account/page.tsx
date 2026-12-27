import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountOrderList } from "@/components/shop/AccountOrderList";
import { MemberLogoutButton } from "@/components/shop/MemberLogoutButton";
import { readDb } from "@/lib/db";
import { currentMember } from "@/lib/member-session";

export const dynamic = "force-dynamic";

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
          登入後下的跟團訂單會出現在下方；同一手機再次登入會回到同一帳號。
        </p>
      </section>

      <section className="rounded-3xl border border-line bg-paper p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-serif-tc text-xl font-bold text-ink">我的跟團訂單</h2>
          <Link href="/" className="text-xs text-sage-ink underline">
            繼續選物
          </Link>
        </div>
        <AccountOrderList orders={orders} />
      </section>
    </main>
  );
}