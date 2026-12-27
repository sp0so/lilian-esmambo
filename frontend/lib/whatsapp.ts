import type { PreOrder, Sale } from "@database/types";
import { SITE_CONFIG } from "@backend/services/demo-store";
import { formatRupiah, formatTanggalWIB, normalizeWhatsAppNumber } from "./utils";

function buildWaUrl(phone62: string, message: string): string {
  const cleanPhone = normalizeWhatsAppNumber(phone62);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

/** Template pelanggan sesuai PRD §2.7 */
export function buildCustomerProductWaUrl(productName: string): string {
  const message = `Halo, saya tertarik membeli Es Mambo ${productName}. Apakah masih tersedia?`;
  return buildWaUrl(SITE_CONFIG.whatsappBusiness, message);
}

/** Template umum kontak WhatsApp */
export function buildGeneralWaUrl(): string {
  return buildWaUrl(
    SITE_CONFIG.whatsappBusiness,
    "Halo Lilian Es Mambo, saya ingin bertanya tentang varian dan ketersediaan produk hari ini.",
  );
}

/** Template format pesanan reseller sesuai PRD §2.7 */
export function buildResellerOrderWaUrl(): string {
  const message = [
    "PESANAN RESELLER",
    "Nama   : [Nama]",
    "Mangga : ... pcs",
    "Cokelat: ... pcs",
    "Melon  : ... pcs",
    "Diambil: [Tanggal, Jam]",
    "Catatan: ...",
  ].join("\n");
  return buildWaUrl(SITE_CONFIG.whatsappBusiness, message);
}

/** Template kirim struk ke mitra sesuai PRD §6.3 */
export function buildReceiptShareWaUrl(
  sale: Sale,
  phone: string,
  receiptUrl: string,
): string {
  const message = `Halo ${sale.customerName}, berikut struk transaksi ${sale.saleCode} tanggal ${formatTanggalWIB(sale.createdAt)}. Total ${sale.totalPcs} pcs, ${formatRupiah(sale.totalAmount)}, status ${sale.status}. Lihat struk: ${receiptUrl}. Terima kasih.`;
  return buildWaUrl(phone, message);
}

/** Template Chat Reseller saat Siap Diambil sesuai PRD §8.3 */
export function buildPreOrderReadyWaUrl(order: PreOrder): string {
  const itemsText = order.items.map((i) => `${i.variantName} ${i.qty} pcs`).join(", ");
  const remaining = Math.max(0, order.totalAmount - order.downPayment);
  const message = `Halo ${order.resellerName}, pesanan ${order.orderCode} sebanyak ${order.totalPcs} pcs sudah siap diambil. Rincian: ${itemsText}. Sisa pembayaran: ${formatRupiah(remaining)}. Jadwal ambil: ${formatTanggalWIB(order.pickupAt)}. Terima kasih.`;
  return buildWaUrl(order.resellerWhatsapp, message);
}
