export type ProductStatus = "pending" | "published";

export type Tier = {
  min: number;
  label: string;
  price: number;
};

export type ProductSource = {
  channel: "whatsapp" | "seed";
  sender: string;
  text: string;
  receivedAt: string;
  imageNote?: string;
};

export type Product = {
  id: string;
  status: ProductStatus;
  brand: string;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  quote: string;
  cutoff: string;
  arrival: string;
  unit: string;
  origPrice: number;
  tiers: Tier[];
  specs: string[];
  images: string[];
  joined: number;
  source: ProductSource;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
};

export type PaymentStatus = "unpaid" | "reported" | "paid";

export type OrderItem = {
  productId: string;
  title: string;
  spec: string;
  qty: number;
  unitPrice: number;
  image: string;
};

export type Order = {
  id: string;
  memberId: string | null;
  name: string;
  phone: string;
  contact: string;
  note: string;
  items: OrderItem[];
  total: number;
  paymentMethod: "fps";
  paymentStatus: PaymentStatus;
  reportedAt: string | null;
  paidAt: string | null;
  createdAt: string;
};

export type Member = {
  id: string;
  phone: string;
  name: string;
  contact: string;
  createdAt: string;
  lastLoginAt: string;
};

export type ShopSettings = {
  brand: string;
  brandEnglish: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImage: string;
  tags: string[];
  campaignEndsAt: string;
  giftThreshold: number;
  giftLabel: string;
  fpsId: string;
  fpsName: string;
  whatsappMessageIds: string[];
  whatsappPendingImages: { sender: string; url: string; at: string; placedOn: string }[];
  whatsappImageNote?: string;
};

export type Database = {
  settings: ShopSettings;
  products: Product[];
  orders: Order[];
  members: Member[];
};

export type ParsedDraft = {
  brand: string;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  quote: string;
  cutoff: string;
  arrival: string;
  unit: string;
  origPrice: number;
  tiers: Tier[];
  specs: string[];
  raw: string;
};
