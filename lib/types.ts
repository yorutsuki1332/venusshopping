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
  deadlineAt: string | null;
  source: ProductSource;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
};

export type PaymentStatus = "unpaid" | "reported" | "paid";

export type OrderStatus = "pending" | "paid" | "arrived" | "completed";

export type OrderItem = {
  productId: string;
  title: string;
  spec: string;
  qty: number;
  unitPrice: number;
  image: string;
};

export type Delivery = {
  isHangLaiGarden: boolean;
  estateOrBuilding: string;
  blockAndFloor: string;
  deliveryNote: string;
};

export type OrderMessage = {
  id: string;
  sender: "customer" | "admin";
  text: string;
  imageMediaId?: string;
  createdAt: string;
};

export type Order = {
  id: string;
  memberId: string | null;
  name: string;
  phone: string;
  contact: string;
  note: string;
  email: string;
  remark: string;
  items: OrderItem[];
  total: number;
  paymentMethod: "fps";
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  paymentReported: boolean;
  reportedAt: string | null;
  paidAt: string | null;
  arrivedAt: string | null;
  completedAt: string | null;
  receiptMediaId: string | null;
  delivery: Delivery;
  messages?: OrderMessage[];
  hasUnreadCustomerMessage?: boolean;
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
  alipayQrMediaId: string | null;
  whatsappNumber: string;
  contactEmail: string;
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
