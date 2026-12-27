export type Role = "owner" | "staf";

export type ProductCategory = "Buah" | "Susu" | "Cokelat" | "Spesial";
export type ProductLabel = "Best Seller" | "New" | "Promo";
export type PublishStatus = "draft" | "published" | "archived";

export type FlavorKey =
  | "mangga"
  | "stroberi"
  | "cokelat"
  | "melon"
  | "alpukat"
  | "susu";

export type PaymentMethod = "Tunai" | "Transfer Bank" | "QRIS" | "Lainnya";
export type SaleStatus = "Pending" | "Paid" | "Cancelled" | "Refunded";
export type SaleSource =
  | "Penjualan Langsung"
  | "Pre-Order WhatsApp"
  | "Lainnya";

export type PreOrderStatus =
  | "Diproses"
  | "Siap Diambil"
  | "Selesai"
  | "Dibatalkan";
export type PaymentStatus = "Belum Bayar" | "DP" | "Lunas";
export type ResellerStatus = "Pending" | "Active" | "Rejected" | "Suspended";

export interface ProductVariant {
  id: string;
  productId: string;
  name: string;
  sku: string;
  flavorKey: FlavorKey;
  category: ProductCategory;
  description: string;
  packagingSize: string;
  storageInfo: string;
  shelfLife: string;
  hpp: number; // internal only — NEVER expose on public catalog or receipt
  retailPrice: number;
  resellerPrice: number;
  physicalQty: number;
  reservedQty: number;
  minStock: number;
  isActive: boolean;
  isFeatured: boolean;
  publishStatus: PublishStatus;
  label?: ProductLabel;
  slug: string;
}

export interface Reseller {
  id: string;
  code: string;
  name: string;
  whatsapp: string; // normalized 62...
  area: string;
  address: string;
  businessType?: string;
  status: ResellerStatus;
  minPurchasePcs: number;
  joinedAt: string;
  totalTransactions: number;
  totalSpend: number;
}

export interface SaleItem {
  variantId: string;
  variantName: string;
  flavorKey: FlavorKey;
  qty: number;
  unitPrice: number;
  unitHpp: number;
}

export interface Sale {
  id: string;
  saleCode: string;
  createdAt: string;
  cashierName: string;
  customerName: string;
  resellerId?: string;
  resellerWhatsapp?: string;
  items: SaleItem[];
  totalPcs: number;
  subtotal: number;
  discount: number;
  totalAmount: number;
  downPayment: number;
  amountPaid: number;
  changeAmount: number;
  paymentMethod: PaymentMethod;
  source: SaleSource;
  status: SaleStatus;
  cancelReason?: string;
  receiptToken: string;
  isReprinted?: boolean;
}

export interface PreOrderItem {
  variantId: string;
  variantName: string;
  flavorKey: FlavorKey;
  qty: number;
  unitPrice: number;
  packed: boolean;
}

export interface PreOrder {
  id: string;
  orderCode: string;
  resellerId: string;
  resellerName: string;
  resellerWhatsapp: string;
  pickupAt: string;
  items: PreOrderItem[];
  totalPcs: number;
  totalAmount: number;
  downPayment: number;
  paymentStatus: PaymentStatus;
  status: PreOrderStatus;
  notes?: string;
  lastChatClickedBy?: string;
  lastChatClickedAt?: string;
  cancelReason?: string;
  createdBy: string;
  createdAt: string;
}

export interface ProductionSummaryRow {
  variantId: string;
  variantName: string;
  flavorKey: FlavorKey;
  orderedQty: number;
  freeStock: number;
  toProduceQty: number;
}

export interface ExpenseItem {
  id: string;
  category: string;
  description: string;
  amount: number;
  date: string;
  isHppIncluded: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  topic: "Umum" | "Pemesanan" | "Reseller" | "Penyimpanan";
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  quote: string;
  area: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  role: Role;
  module: string;
  action: string;
  detail: string;
  createdAt: string;
}

export interface SiteConfig {
  brandName: string;
  tagline: string;
  whatsappBusiness: string; // 62...
  whatsappDisplay: string;
  address: string;
  hours: string;
  mapsUrl: string;
  instagramHandle: string;
  minResellerPcs: number;
  showResellerPricePublic: boolean;
  deliveryInfo: string;
}

export interface APIError {
  error: {
    code:
      | "VALIDATION_ERROR"
      | "UNAUTHORIZED"
      | "FORBIDDEN"
      | "NOT_FOUND"
      | "CONFLICT"
      | "INSUFFICIENT_STOCK"
      | "MIN_PURCHASE_NOT_MET"
      | "IDEMPOTENCY_KEY_REUSED"
      | "INTERNAL_ERROR";
    message: string;
    details?: unknown;
  };
}
