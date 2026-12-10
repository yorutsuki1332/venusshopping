import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { readDb } from "./db";
import type { Member } from "./types";

export const MEMBER_COOKIE = "atelier_member";

function secret() {
  return process.env.AUTH_SECRET || "atelier-seoul-local-dev-secret";
}

export function memberToken(memberId: string) {
  const sig = createHmac("sha256", secret()).update(`atelier-member-v1:${memberId}`).digest("hex");
  return `${memberId}.${sig}`;
}

export function memberIdFromToken(token: string | undefined | null): string | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const memberId = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!memberId || !sig) return null;
  const expected = createHmac("sha256", secret()).update(`atelier-member-v1:${memberId}`).digest("hex");
  const left = Buffer.from(sig);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return null;
  if (!timingSafeEqual(left, right)) return null;
  return memberId;
}

export function memberCookieOptions(maxAge = 60 * 60 * 24 * 30) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge,
  };
}

export async function currentMember(): Promise<Member | null> {
  const jar = await cookies();
  const memberId = memberIdFromToken(jar.get(MEMBER_COOKIE)?.value);
  if (!memberId) return null;
  const db = await readDb();
  return db.members.find((item) => item.id === memberId) ?? null;
}
