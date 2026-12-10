import Link from "next/link";
import { redirect } from "next/navigation";
import { MemberLoginForm } from "@/components/shop/MemberLoginForm";
import { currentMember } from "@/lib/member-session";

export const dynamic = "force-dynamic";

export default async function MemberLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const member = await currentMember();
  const { next } = await searchParams;
  const nextPath = next?.startsWith("/") ? next : "/account";
  if (member) redirect(nextPath);

  return (
    <main className="mx-auto max-w-md px-5 py-10">
      <MemberLoginForm nextPath={nextPath} />
      <p className="mt-5 text-center text-xs text-pebble">
        <Link href="/" className="underline">
          回選物團
        </Link>
      </p>
    </main>
  );
}
