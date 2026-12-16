function isProductionRuntime() {
  return process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build";
}

/** 正式機（含本機 next start）啟動時必須有密鑰；Vercel Preview 允許先開站，後台登入仍會在使用時檢查。 */
function requiresStartupSecrets() {
  if (!isProductionRuntime()) return false;
  if (process.env.VERCEL_ENV === "preview") return false;
  return true;
}

export function authSecret() {
  const secret = process.env.AUTH_SECRET?.trim();
  if (secret) return secret;
  if (isProductionRuntime()) throw new Error("正式環境必須設定 AUTH_SECRET");
  return "atelier-seoul-local-dev-secret";
}

export function adminPassword() {
  const password = process.env.ADMIN_PASSWORD;
  if (password) return password;
  if (isProductionRuntime()) throw new Error("正式環境必須設定 ADMIN_PASSWORD");
  return "seoul-admin";
}

export function assertProductionSecrets() {
  if (process.env.NEXT_RUNTIME && process.env.NEXT_RUNTIME !== "nodejs") return;
  if (!requiresStartupSecrets()) return;
  if (!process.env.ADMIN_PASSWORD || !process.env.AUTH_SECRET?.trim()) {
    throw new Error("正式環境必須設定 ADMIN_PASSWORD 與 AUTH_SECRET");
  }
}
