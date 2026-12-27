import type { FlavorKey, PreOrderStatus, SaleStatus } from "@database/types";

export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount);
  return `Rp ${rounded.toLocaleString("id-ID")}`;
}

export function formatNumber(value: number): string {
  return value.toLocaleString("id-ID");
}

export function formatTanggalWIB(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function normalizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export const FLAVOR_STYLES: Record<
  FlavorKey,
  { bg: string; text: string; dot: string; plate: string; plateAccent: string }
> = {
  mangga: {
    bg: "bg-mangga-soft",
    text: "text-[#78350f]",
    dot: "bg-mangga-primary",
    plate: "from-[#ffe07d] to-[#ffb703]",
    plateAccent: "#9a5b00",
  },
  stroberi: {
    bg: "bg-stroberi-soft",
    text: "text-[#9f1239]",
    dot: "bg-stroberi-accent",
    plate: "from-[#ff9ebb] to-[#d6285a]",
    plateAccent: "#881337",
  },
  cokelat: {
    bg: "bg-cokelat-soft",
    text: "text-cokelat-flavor",
    dot: "bg-cokelat-flavor",
    plate: "from-[#a47148] to-[#6b3e26]",
    plateAccent: "#432211",
  },
  melon: {
    bg: "bg-melon-soft",
    text: "text-melon-flavor",
    dot: "bg-[#22c55e]",
    plate: "from-[#a7f3c1] to-[#22c55e]",
    plateAccent: "#14532d",
  },
  alpukat: {
    bg: "bg-alpukat-soft",
    text: "text-alpukat-flavor",
    dot: "bg-[#65a30d]",
    plate: "from-[#d9f99d] to-[#65a30d]",
    plateAccent: "#365314",
  },
  susu: {
    bg: "bg-susu-soft",
    text: "text-susu-flavor",
    dot: "bg-[#3b82f6]",
    plate: "from-[#dbeafe] to-[#60a5fa]",
    plateAccent: "#1e3a8a",
  },
};

export const PREORDER_STATUS_STYLES: Record<PreOrderStatus, string> = {
  Diproses: "bg-status-warning-soft text-status-warning",
  "Siap Diambil": "bg-pandan-soft text-pandan-action",
  Selesai: "bg-surface-sunken text-ink-secondary",
  Dibatalkan: "bg-status-danger-soft text-status-danger",
};

export const SALE_STATUS_STYLES: Record<SaleStatus, string> = {
  Paid: "bg-pandan-soft text-pandan-action",
  Pending: "bg-status-warning-soft text-status-warning",
  Cancelled: "bg-status-danger-soft text-status-danger",
  Refunded: "bg-status-info-soft text-status-info",
};
