import { randomBytes } from "crypto";
import fs from "fs";
import path from "path";
import postgres from "postgres";
import { defaultDelivery, syncLegacyPayment } from "./order-flow";
import type { Database } from "./types";

const runtimeRoot = process.env.VERCEL ? path.join("/tmp", "atelier") : process.cwd();
const dataDir = path.join(runtimeRoot, "data");
const dbFile = path.join(dataDir, "store.json");

export const DEFAULT_HERO_TITLE = "全球好物，乜都有得買";
export const DEFAULT_HERO_SUBTITLE =
  "韓國美妝、日本食品、台灣手信、歐洲家居，為你搜羅世界各地心頭好。恆麗園住客專享：一件都免費送貨到座頭！";
export const DEFAULT_HERO_TAGS = [
  "#全球好物",
  "#韓國美妝",
  "#日本食品",
  "#台灣手信",
  "#恆麗園免費送貨",
] as const;

const LEGACY_HERO_TAG_SETS: string[][] = [
  ["#女神又shopping", "#VenusShopping", "#閨蜜跟團"],
  ["#漢南洞設計師", "#莫蘭迪奶茶色", "#小眾香氛蠟燭"],
];

function tagsEqual(a: string[], b: string[]) {
  return a.length === b.length && a.every((tag, index) => tag === b[index]);
}

function heroSnapshot(settings: Database["settings"]) {
  return JSON.stringify({
    heroTitle: settings.heroTitle,
    heroSubtitle: settings.heroSubtitle,
    tags: settings.tags,
  });
}

function giftSnapshot(settings: Database["settings"]) {
  return `${settings.giftThreshold}:${settings.giftLabel ?? ""}`;
}

function applyDefaultHero(settings: Database["settings"]) {
  settings.heroTitle = DEFAULT_HERO_TITLE;
  settings.heroSubtitle = DEFAULT_HERO_SUBTITLE;
  settings.tags = [...DEFAULT_HERO_TAGS];
}

/** 舊示範店／一期前預設文案：一次整組升級為新版 Hero。 */
function shouldUpgradeLegacyHero(settings: Database["settings"]) {
  const title = settings.heroTitle?.trim() ?? "";
  const subtitle = settings.heroSubtitle?.trim() ?? "";
  const tags = settings.tags ?? [];

  const hasLegacyTags =
    LEGACY_HERO_TAG_SETS.some((set) => tagsEqual(tags, set)) ||
    tags.some((tag) => /漢南洞設計師|莫蘭迪奶茶色|小眾香氛蠟燭|#VenusShopping|#閨蜜跟團/.test(tag));

  const hasLegacySubtitle =
    subtitle.startsWith("女神又shopping 精選日常好物") ||
    subtitle.includes("付款方式會在訂單頁顯示") ||
    /首爾漢南洞|漢南洞工作室|韓劇女主角/.test(subtitle);

  if (!title) return true;
  if (title.includes("Effortless Chic") || title.includes("溫柔選物")) return true;
  if (title === DEFAULT_HERO_TITLE) return hasLegacyTags || hasLegacySubtitle;

  return hasLegacyTags || hasLegacySubtitle || /^Venus shopping —/.test(title);
}

function migrateLegacyHero(settings: Database["settings"]) {
  if (shouldUpgradeLegacyHero(settings)) {
    applyDefaultHero(settings);
  }
}

/** 舊示範店滿額贈品文案（NT$／首爾帆布袋）— 清空門檻與文案。 */
function migrateLegacyGift(settings: Database["settings"]) {
  const label = String(settings.giftLabel ?? "");
  if (label.includes("滿 NT$") || label.includes("首爾品牌帆布袋")) {
    settings.giftThreshold = 0;
    settings.giftLabel = "";
  }
}

function seed(): Database {
  const ends = new Date(Date.now() + (14 * 60 + 28) * 60 * 1000).toISOString();
  return {
    settings: {
      brand: "女神又shopping",
      brandEnglish: "Venus shopping",
      heroTitle: DEFAULT_HERO_TITLE,
      heroSubtitle: DEFAULT_HERO_SUBTITLE,
      heroImage: "",
      tags: [...DEFAULT_HERO_TAGS],
      campaignEndsAt: ends,
      giftThreshold: 2000,
      giftLabel: "",
      fpsId: "",
      fpsName: "",
      alipayQrMediaId: null,
      whatsappNumber: "",
      contactEmail: "",
      whatsappMessageIds: [],
      whatsappPendingImages: [],
    },
    products: [],
    orders: [],
    members: [],
  };
}

function ensure() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(dbFile)) {
    fs.writeFileSync(dbFile, JSON.stringify(seed(), null, 2), "utf8");
  }
}

function save(db: Database) {
  const tmp = `${dbFile}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
  try {
    fs.renameSync(tmp, dbFile);
  } catch {
    fs.copyFileSync(tmp, dbFile);
    fs.unlinkSync(tmp);
  }
}

function databaseUrl() {
  return (
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.STORAGE_POSTGRES_URL ||
    process.env.STORAGE_DATABASE_URL ||
    ""
  );
}

export function shopStoreKind() {
  return databaseUrl() ? "postgres" : "file";
}

export async function saveImageBytes(buffer: Buffer, mime: string) {
  const id = `${Date.now()}-${randomBytes(4).toString("hex")}`;
  const db = sql();
  await db`
    create table if not exists shop_files (
      id text primary key,
      mime text not null,
      bytes bytea not null
    )
  `;
  await db`insert into shop_files (id, mime, bytes) values (${id}, ${mime}, ${buffer})`;
  return `/api/media/${id}`;
}

export async function readImageBytes(id: string) {
  if (!databaseUrl()) return null;
  const [row] = await sql()<{ mime: string; bytes: Uint8Array }[]>`
    select mime, bytes from shop_files where id = ${id}
  `;
  return row ?? null;
}

export async function deleteImageBytes(ids: string[]) {
  const clean = ids.filter((id) => /^[a-z0-9-]+$/i.test(id));
  if (!databaseUrl() || clean.length === 0) return;
  const db = sql();
  await db`delete from shop_files where id in ${db(clean)}`;
}

function normalize(db: Database): Database {
  db.settings.brand ||= "女神又shopping";
  db.settings.brandEnglish ||= "Venus shopping";
  if (db.settings.brand.includes("ATELIER SEOUL")) {
    db.settings.brand = "女神又shopping";
  }
  if (!db.settings.brandEnglish || db.settings.brandEnglish.includes("ATELIER")) {
    db.settings.brandEnglish = "Venus shopping";
  }
  migrateLegacyHero(db.settings);
  migrateLegacyGift(db.settings);
  db.settings.heroImage ??= "";
  db.settings.tags ??= [...DEFAULT_HERO_TAGS];
  db.settings.fpsId ??= "";
  db.settings.fpsName ??= "";
  db.settings.alipayQrMediaId ??= null;
  db.settings.whatsappNumber ??= "";
  db.settings.contactEmail ??= "";
  if (!Number.isFinite(db.settings.giftThreshold)) db.settings.giftThreshold = 2000;
  db.settings.giftLabel ??= "";
  db.settings.whatsappMessageIds ??= [];
  db.settings.whatsappPendingImages ??= [];
  for (const product of db.products) {
    product.description ??= "";
    product.cutoff ??= "";
    product.arrival ??= "";
    product.unit ??= "";
    product.deadlineAt ??= null;
  }
  db.members ??= [];
  for (const order of db.orders) {
    order.memberId ??= null;
    order.paymentStatus ??= "unpaid";
    order.reportedAt ??= null;
    order.paidAt ??= null;
    order.arrivedAt ??= null;
    order.completedAt ??= null;
    order.receiptMediaId ??= null;
    order.email ??= "";
    order.note ??= "";
    if (!order.remark) order.remark = order.note;
    if (!order.status) order.status = order.paymentStatus === "paid" ? "paid" : "pending";
    if (typeof order.paymentReported !== "boolean") {
      order.paymentReported = order.paymentStatus === "reported" || Boolean(order.reportedAt);
    }
    if (!order.delivery || typeof order.delivery !== "object") {
      order.delivery = defaultDelivery();
    } else {
      if (typeof order.delivery.isHangLaiGarden !== "boolean") order.delivery.isHangLaiGarden = true;
      order.delivery.estateOrBuilding = String(order.delivery.estateOrBuilding ?? "").trim()
        || (order.delivery.isHangLaiGarden ? "恆麗園" : "");
      order.delivery.blockAndFloor = String(order.delivery.blockAndFloor ?? "");
      order.delivery.deliveryNote = String(order.delivery.deliveryNote ?? "");
    }
    order.messages ??= [];
    order.hasUnreadCustomerMessage ??= false;
    syncLegacyPayment(order);
  }
  return db;
}

function readFileDb(): Database {
  ensure();
  const db = JSON.parse(fs.readFileSync(dbFile, "utf8")) as Database;
  const beforeHero = heroSnapshot(db.settings);
  const beforeGift = giftSnapshot(db.settings);
  normalize(db);
  if (heroSnapshot(db.settings) !== beforeHero || giftSnapshot(db.settings) !== beforeGift) save(db);
  return db;
}

let sqlClient: postgres.Sql | null = null;

function sql() {
  const url = databaseUrl();
  sqlClient ??= postgres(url, { ssl: "require", max: 1, prepare: false });
  return sqlClient;
}

async function ensureRemote() {
  const db = sql();
  await db`
    create table if not exists shop_state (
      id integer primary key,
      body jsonb not null
    )
  `;
  await db`
    insert into shop_state (id, body)
    values (1, ${db.json(seed())})
    on conflict (id) do nothing
  `;
}

async function readRemote(): Promise<Database> {
  await ensureRemote();
  const [row] = await sql()<{ body: Database }[]>`select body from shop_state where id = 1`;
  const beforeHero = heroSnapshot(row.body.settings);
  const beforeGift = giftSnapshot(row.body.settings);
  const db = normalize(row.body);
  if (heroSnapshot(db.settings) !== beforeHero || giftSnapshot(db.settings) !== beforeGift) {
    await sql()`update shop_state set body = ${sql().json(db)} where id = 1`;
  }
  return db;
}

export async function readDb(): Promise<Database> {
  if (databaseUrl()) return readRemote();
  return readFileDb();
}

const lockFile = `${dbFile}.lock`;

function sleepSync(ms: number) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function withLock<T>(fn: () => T): T {
  ensure();
  const started = Date.now();
  let fd: number | null = null;
  while (fd === null) {
    try {
      fd = fs.openSync(lockFile, "wx");
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== "EEXIST") throw error;
      try {
        const stat = fs.statSync(lockFile);
        if (Date.now() - stat.mtimeMs > 10000) fs.unlinkSync(lockFile);
      } catch {
        // 另一個寫入剛把鎖釋放。
      }
      if (Date.now() - started > 5000) throw new Error("商店資料暫時忙碌，請再試一次");
      sleepSync(25);
    }
  }
  try {
    return fn();
  } finally {
    fs.closeSync(fd);
    fs.unlinkSync(lockFile);
  }
}

async function withRemote<T>(mutator: (db: Database) => T): Promise<T> {
  await ensureRemote();
  return sql().begin(async (tx) => {
    const [row] = await tx<{ body: Database }[]>`select body from shop_state where id = 1 for update`;
    const db = normalize(row.body);
    const result = mutator(db);
    await tx`update shop_state set body = ${tx.json(db)} where id = 1`;
    return result;
  });
}

export function withDb<T>(mutator: (db: Database) => T): Promise<T> {
  if (databaseUrl()) return withRemote(mutator);
  return Promise.resolve().then(() =>
    withLock(() => {
      const db = readFileDb();
      const result = mutator(db);
      save(db);
      return result;
    }),
  );
}

export function newId(prefix: string) {
  return `${prefix}_${randomBytes(5).toString("hex")}`;
}

export function newOrderId() {
  return `o_${randomBytes(12).toString("hex")}`;
}

export function uploadDir() {
  const dir = process.env.VERCEL
    ? path.join("/tmp", "atelier", "uploads")
    : path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}
