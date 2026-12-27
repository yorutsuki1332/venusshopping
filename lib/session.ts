import { createHmac, timingSafeEqual } from "crypto";
import { adminPassword, authSecret } from "./secrets";

export const SESSION_COOKIE = "atelier_session";

function secret() {
  return authSecret();
}

export function expectedToken() {
  return createHmac("sha256", secret()).update("atelier-admin-v1").digest("hex");
}

export function passwordMatches(input: string) {
  const expected = adminPassword();
  const left = Buffer.from(input);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function isValidSession(token: string | undefined | null) {
  if (!token) return false;
  const expected = expectedToken();
  const left = Buffer.from(token);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
