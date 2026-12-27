import type {
  ExpenseItem,
  PreOrder,
  ProductVariant,
  ProductionSummaryRow,
  Sale,
} from "@database/types";

export function getFreeStock(variant: Pick<ProductVariant, "physicalQty" | "reservedQty">): number {
  return Math.max(0, variant.physicalQty - variant.reservedQty);
}

/**
 * Rumus PRD §8.1:
 * Harus dibuat = total pesanan Diproses dalam filter - stok bebas (minimal 0)
 */
export function calculateProductionSummary(
  variants: ProductVariant[],
  orders: PreOrder[],
): ProductionSummaryRow[] {
  const orderedMap = new Map<string, number>();

  for (const order of orders) {
    if (order.status !== "Diproses") continue;
    for (const item of order.items) {
      orderedMap.set(
        item.variantId,
        (orderedMap.get(item.variantId) ?? 0) + item.qty,
      );
    }
  }

  return variants
    .filter((v) => v.isActive)
    .map((variant) => {
      const orderedQty = orderedMap.get(variant.id) ?? 0;
      const freeStock = getFreeStock(variant);
      const toProduceQty = Math.max(0, orderedQty - freeStock);
      return {
        variantId: variant.id,
        variantName: variant.name,
        flavorKey: variant.flavorKey,
        orderedQty,
        freeStock,
        toProduceQty,
      };
    });
}

/**
 * Rumus PRD §11.2:
 * Pendapatan bersih = penjualan Paid setelah diskon (dan retur valid)
 * Laba kotor = pendapatan bersih - HPP produk terjual
 * Laba bersih = laba kotor - biaya operasional (tidak termasuk yang sudah masuk HPP)
 */
export function calculateProfitSummary(sales: Sale[], expenses: ExpenseItem[]) {
  const paidSales = sales.filter((s) => s.status === "Paid");
  const grossSales = paidSales.reduce((sum, s) => sum + s.subtotal, 0);
  const totalDiscount = paidSales.reduce((sum, s) => sum + s.discount, 0);
  const netRevenue = grossSales - totalDiscount;

  const totalHpp = paidSales.reduce(
    (sum, s) =>
      sum + s.items.reduce((itemSum, item) => itemSum + item.unitHpp * item.qty, 0),
    0,
  );

  const grossProfit = netRevenue - totalHpp;
  const operatingExpenses = expenses
    .filter((e) => !e.isHppIncluded)
    .reduce((sum, e) => sum + e.amount, 0);
  const netProfit = grossProfit - operatingExpenses;

  return {
    grossSales,
    totalDiscount,
    netRevenue,
    totalHpp,
    grossProfit,
    operatingExpenses,
    netProfit,
    totalTransactions: paidSales.length,
    totalPcsSold: paidSales.reduce((sum, s) => sum + s.totalPcs, 0),
  };
}

export function generateSaleCode(seq: number, date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const n = String(seq).padStart(4, "0");
  return `TRX-${y}${m}${d}-${n}`;
}

export function generateReceiptToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "");
  }
  return `rcpt-${Date.now().toString(36)}`;
}
