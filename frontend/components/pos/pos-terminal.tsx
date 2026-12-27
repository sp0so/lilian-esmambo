"use client";

import { useMemo, useState } from "react";
import type { PaymentMethod, ProductVariant, Sale } from "@database/types";
import {
  INITIAL_RESELLERS,
  INITIAL_VARIANTS,
  generateReceiptToken,
  generateSaleCode,
  getFreeStock,
} from "@backend";
import { FLAVOR_STYLES, cn, formatRupiah } from "@/lib/utils";
import { buildReceiptShareWaUrl, buildResellerOrderWaUrl } from "@/lib/whatsapp";
import { AppShell } from "@/components/layout/app-shell";
import { ThermalReceipt } from "@/components/pos/thermal-receipt";
import {
  AlertCircleIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  MessageCircleIcon,
  PrinterIcon,
  ShareIcon,
  XIcon,
} from "@/components/ui/icons";

const PAYMENT_METHODS: PaymentMethod[] = ["Tunai", "QRIS", "Transfer Bank", "Lainnya"];

export function PosTerminal() {
  const [variants, setVariants] = useState<ProductVariant[]>(INITIAL_VARIANTS);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [pulsedId, setPulsedId] = useState<string | null>(null);
  const [selectedResellerId, setSelectedResellerId] = useState<string>("");
  const [discountInput, setDiscountInput] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Tunai");
  const [cashInput, setCashInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [savedSale, setSavedSale] = useState<Sale | null>(null);
  const [isReprint, setIsReprint] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [saleCounter, setSaleCounter] = useState(13);

  const activeResellers = useMemo(
    () => INITIAL_RESELLERS.filter((r) => r.status === "Active"),
    [],
  );

  const selectedReseller = useMemo(
    () => activeResellers.find((r) => r.id === selectedResellerId) ?? null,
    [activeResellers, selectedResellerId],
  );

  const lines = useMemo(() => {
    return variants
      .filter((v) => v.isActive)
      .map((variant) => {
        const qty = quantities[variant.id] ?? 0;
        const unitPrice = selectedReseller ? variant.resellerPrice : variant.retailPrice;
        return { variant, qty, unitPrice, freeStock: getFreeStock(variant) };
      });
  }, [variants, quantities, selectedReseller]);

  const totalPcs = useMemo(() => lines.reduce((sum, l) => sum + l.qty, 0), [lines]);
  const subtotal = useMemo(
    () => lines.reduce((sum, l) => sum + l.qty * l.unitPrice, 0),
    [lines],
  );
  const discount = Math.max(0, Number.parseInt(discountInput || "0", 10) || 0);
  const totalAmount = Math.max(0, subtotal - discount);
  const amountPaid =
    paymentMethod === "Tunai"
      ? Math.max(0, Number.parseInt(cashInput || "0", 10) || 0)
      : totalAmount;
  const changeAmount = paymentMethod === "Tunai" ? Math.max(0, amountPaid - totalAmount) : 0;

  const stockViolation = lines.find((l) => l.qty > l.freeStock);
  const belowMinReseller =
    Boolean(selectedReseller) && totalPcs > 0 && totalPcs < (selectedReseller?.minPurchasePcs ?? 50);

  function triggerQty(variantId: string, nextVal: number) {
    const safe = Math.max(0, Math.floor(nextVal));
    setErrorMsg("");
    setQuantities((prev) => ({ ...prev, [variantId]: safe }));
    setPulsedId(variantId);
    setTimeout(() => setPulsedId((cur) => (cur === variantId ? null : cur)), 140);
  }

  function handleSaveSale() {
    setErrorMsg("");
    if (totalPcs === 0) {
      setErrorMsg("Masukkan jumlah minimal 1 pcs pada salah satu varian.");
      return;
    }
    if (stockViolation) {
      setErrorMsg(
        `Stok bebas ${stockViolation.variant.name} tersisa ${stockViolation.freeStock} pcs. Kurangi jumlah atau pesan kekurangan lewat Pre-Order WhatsApp.`,
      );
      return;
    }
    if (belowMinReseller && selectedReseller) {
      setErrorMsg(
        `Minimal pembelian reseller ${selectedReseller.name} adalah ${selectedReseller.minPurchasePcs} pcs total (saat ini ${totalPcs} pcs).`,
      );
      return;
    }
    if (paymentMethod === "Tunai" && amountPaid < totalAmount) {
      setErrorMsg("Nominal tunai kurang dari total pembayaran.");
      return;
    }

    const sale: Sale = {
      id: `sale-${Date.now()}`,
      saleCode: generateSaleCode(saleCounter),
      createdAt: new Date().toISOString(),
      cashierName: "Staf A",
      customerName: selectedReseller ? selectedReseller.name : "Pelanggan Umum",
      resellerId: selectedReseller?.id,
      resellerWhatsapp: selectedReseller?.whatsapp,
      items: lines
        .filter((l) => l.qty > 0)
        .map((l) => ({
          variantId: l.variant.id,
          variantName: l.variant.name,
          flavorKey: l.variant.flavorKey,
          qty: l.qty,
          unitPrice: l.unitPrice,
          unitHpp: l.variant.hpp,
        })),
      totalPcs,
      subtotal,
      discount,
      totalAmount,
      downPayment: 0,
      amountPaid,
      changeAmount,
      paymentMethod,
      source: "Penjualan Langsung",
      status: "Paid",
      receiptToken: generateReceiptToken(),
    };

    // Pengurangan stok fisik lokal (di produksi dilakukan via RPC PostgreSQL atomik)
    setVariants((prev) =>
      prev.map((v) => {
        const used = quantities[v.id] ?? 0;
        if (used <= 0) return v;
        return { ...v, physicalQty: Math.max(0, v.physicalQty - used) };
      }),
    );
    setSaleCounter((c) => c + 1);
    setSavedSale(sale);
    setIsReprint(false);
    setQuantities({});
    setDiscountInput("0");
    setCashInput("");
  }

  function getReceiptUrl(sale: Sale) {
    if (typeof window === "undefined") return `/r/${sale.receiptToken}`;
    return `${window.location.origin}/r/${sale.receiptToken}`;
  }

  async function handleCopyReceiptLink() {
    if (!savedSale) return;
    try {
      await navigator.clipboard.writeText(getReceiptUrl(savedSale));
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  }

  async function handleNativeShare() {
    if (!savedSale) return;
    const url = getReceiptUrl(savedSale);
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `Struk ${savedSale.saleCode}`,
          text: `Struk Lilian Es Mambo ${savedSale.saleCode} (${savedSale.totalPcs} pcs, ${formatRupiah(savedSale.totalAmount)})`,
          url,
        });
      } catch {
        // user cancelled share
      }
    } else {
      handleDownloadReceiptText();
    }
  }

  function handleDownloadReceiptText() {
    if (!savedSale) return;
    const content = [
      "LILIAN ES MAMBO",
      `${savedSale.saleCode}`,
      `Pembeli: ${savedSale.customerName}`,
      "------------------------------",
      ...savedSale.items.map(
        (i) => `${i.variantName} ${i.qty} x ${i.unitPrice} = ${i.qty * i.unitPrice}`,
      ),
      "------------------------------",
      `Total pcs: ${savedSale.totalPcs}`,
      `TOTAL: ${formatRupiah(savedSale.totalAmount)}`,
      `${savedSale.paymentMethod}: ${formatRupiah(savedSale.amountPaid)}`,
      `Kembali: ${formatRupiah(savedSale.changeAmount)}`,
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${savedSale.saleCode}.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <AppShell
      role="staf"
      title="Input Penjualan Langsung (POS)"
      subtitle="Semua varian aktif tampil dalam satu layar dengan validasi stok bebas otomatis."
    >
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Daftar Varian Multi-Input */}
        <section className="space-y-4 xl:col-span-8">
          <div className="flex flex-col gap-3 rounded-[14px] border border-border-default bg-surface p-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="w-full sm:max-w-sm">
              <label htmlFor="pos-reseller" className="mb-1.5 block text-sm font-medium">
                Pilih Pelanggan / Reseller Aktif
              </label>
              <select
                id="pos-reseller"
                value={selectedResellerId}
                onChange={(e) => setSelectedResellerId(e.target.value)}
                className="h-11 w-full rounded-[10px] border border-border-default bg-surface px-3 text-sm"
              >
                <option value="">Pelanggan Umum (Harga Eceran)</option>
                {activeResellers.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} — Min. {r.minPurchasePcs} pcs (Harga Reseller)
                  </option>
                ))}
              </select>
            </div>
            {selectedReseller && (
              <p className="rounded-[8px] bg-pandan-soft px-3 py-2 text-xs font-semibold text-pandan-action">
                Harga Reseller aktif · Min. {selectedReseller.minPurchasePcs} pcs campur
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {lines.map(({ variant, qty, unitPrice, freeStock }) => {
              const flavor = FLAVOR_STYLES[variant.flavorKey];
              const overStock = qty > freeStock;
              const isOut = freeStock === 0;
              return (
                <div
                  key={variant.id}
                  className={cn(
                    "rounded-[14px] border bg-surface p-4 transition-colors",
                    overStock ? "border-status-danger" : "border-border-default",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className={cn("h-3 w-3 shrink-0 rounded-full", flavor.dot)} />
                      <div>
                        <p className="font-semibold text-ink-primary">{variant.name}</p>
                        <p className="text-xs text-ink-muted tabular-nums">
                          {formatRupiah(unitPrice)} / pcs
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "rounded-[6px] px-2 py-1 text-xs font-semibold tabular-nums",
                        isOut
                          ? "bg-status-danger-soft text-status-danger"
                          : freeStock <= variant.minStock
                            ? "bg-status-warning-soft text-status-warning"
                            : "bg-surface-tinted text-ink-secondary",
                      )}
                    >
                      Bebas: {freeStock}
                    </span>
                  </div>

                  <div className="mt-3.5 flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      inputMode="numeric"
                      aria-label={`Jumlah ${variant.name}`}
                      value={qty === 0 ? "" : qty}
                      placeholder="0"
                      onChange={(e) =>
                        triggerQty(variant.id, Number.parseInt(e.target.value || "0", 10) || 0)
                      }
                      className={cn(
                        "h-11 w-20 rounded-[10px] border bg-surface text-center text-base font-semibold tabular-nums",
                        overStock ? "border-status-danger text-status-danger" : "border-border-default",
                        pulsedId === variant.id && "animate-qty-pulse",
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => triggerQty(variant.id, qty + 1)}
                      className="h-11 min-w-[44px] flex-1 rounded-[10px] bg-surface-tinted text-sm font-semibold text-ink-primary transition-colors hover:bg-pandan-soft hover:text-pandan-action active:scale-[0.96]"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerQty(variant.id, qty + 5)}
                      className="h-11 min-w-[44px] flex-1 rounded-[10px] bg-surface-tinted text-sm font-semibold text-ink-primary transition-colors hover:bg-pandan-soft hover:text-pandan-action active:scale-[0.96]"
                    >
                      +5
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerQty(variant.id, qty + 10)}
                      className="h-11 min-w-[44px] flex-1 rounded-[10px] bg-surface-tinted text-sm font-semibold text-ink-primary transition-colors hover:bg-pandan-soft hover:text-pandan-action active:scale-[0.96]"
                    >
                      +10
                    </button>
                  </div>

                  {overStock && (
                    <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-status-danger">
                      <AlertCircleIcon className="h-3.5 w-3.5 shrink-0" />
                      Melebihi stok bebas.{" "}
                      <a
                        href={buildResellerOrderWaUrl()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                      >
                        Pesan via WA
                      </a>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Panel Ringkasan Pembayaran */}
        <aside className="xl:col-span-4">
          <div className="sticky top-20 rounded-[14px] border border-border-default bg-surface p-5">
            <h2 className="text-lg font-semibold text-ink-primary">Ringkasan Transaksi</h2>

            <dl className="mt-4 space-y-2.5 text-sm tabular-nums" aria-live="polite">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Total pcs</dt>
                <dd className="font-semibold text-ink-primary">{totalPcs} pcs</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Subtotal</dt>
                <dd className="font-medium">{formatRupiah(subtotal)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="pos-discount" className="text-ink-muted">
                  Diskon (Rp)
                </label>
                <input
                  id="pos-discount"
                  type="number"
                  min={0}
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                  className="h-9 w-28 rounded-[8px] border border-border-default px-2.5 text-right text-sm tabular-nums"
                />
              </div>
              <div className="flex justify-between border-t border-border-default pt-3 text-base font-bold">
                <dt>Total Bayar</dt>
                <dd className="text-pandan-action">{formatRupiah(totalAmount)}</dd>
              </div>
            </dl>

            <div className="mt-5">
              <p className="mb-2 text-sm font-medium">Metode pembayaran</p>
              <div className="grid grid-cols-2 gap-2">
                {PAYMENT_METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={cn(
                      "h-10 rounded-[10px] text-xs font-semibold transition-colors",
                      paymentMethod === m
                        ? "bg-ink-primary text-white"
                        : "border border-border-default bg-surface text-ink-secondary hover:bg-surface-tinted",
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod === "Tunai" && (
              <div className="mt-4 space-y-2">
                <label htmlFor="pos-cash" className="block text-sm font-medium">
                  Uang diterima (Rp)
                </label>
                <input
                  id="pos-cash"
                  type="number"
                  min={0}
                  placeholder={String(totalAmount)}
                  value={cashInput}
                  onChange={(e) => setCashInput(e.target.value)}
                  className="h-11 w-full rounded-[10px] border border-border-default px-3.5 text-sm font-semibold tabular-nums"
                />
                <div className="flex justify-between text-sm tabular-nums">
                  <span className="text-ink-muted">Kembalian</span>
                  <span className="font-semibold text-ink-primary">
                    {formatRupiah(changeAmount)}
                  </span>
                </div>
              </div>
            )}

            {errorMsg && (
              <p role="alert" className="mt-4 rounded-[8px] bg-status-danger-soft p-3 text-xs font-medium text-status-danger">
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              onClick={handleSaveSale}
              className="mt-5 h-12 w-full rounded-[10px] bg-pandan-action text-sm font-semibold text-white transition-colors hover:bg-pandan-action-hover active:scale-[0.98]"
            >
              Simpan & Buat Struk
            </button>
          </div>
        </aside>
      </div>

      {/* Modal Struk Thermal 58 mm & Share Sheet */}
      {savedSale && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Struk transaksi dan opsi bagikan"
        >
          <div className="animate-modal-in max-h-[92vh] w-full max-w-md overflow-y-auto rounded-[20px] bg-surface-tinted p-5 shadow-overlay">
            <div className="no-print mb-4 flex items-center justify-between">
              <p className="font-semibold text-ink-primary">Struk Siap Dibagikan</p>
              <button
                type="button"
                aria-label="Tutup struk"
                onClick={() => setSavedSale(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-border-default bg-surface"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>

            <ThermalReceipt sale={savedSale} isReprinted={isReprint} />

            <div className="no-print mt-4 grid grid-cols-2 gap-2">
              <a
                href={buildReceiptShareWaUrl(
                  savedSale,
                  savedSale.resellerWhatsapp ?? "6281234567890",
                  getReceiptUrl(savedSale),
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] bg-pandan-action px-3 text-xs font-semibold text-white hover:bg-pandan-action-hover"
              >
                <MessageCircleIcon className="h-4 w-4" />
                Kirim WA Mitra
              </a>
              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] border border-border-default bg-surface px-3 text-xs font-semibold hover:bg-surface-sunken"
              >
                <ShareIcon className="h-4 w-4" />
                Bagikan File
              </button>
              <button
                type="button"
                onClick={handleCopyReceiptLink}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] border border-border-default bg-surface px-3 text-xs font-semibold hover:bg-surface-sunken"
              >
                {copiedLink ? <CheckIcon className="h-4 w-4 text-pandan-action" /> : <CopyIcon className="h-4 w-4" />}
                {copiedLink ? "Tersalin" : "Salin Tautan"}
              </button>
              <button
                type="button"
                onClick={handleDownloadReceiptText}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] border border-border-default bg-surface px-3 text-xs font-semibold hover:bg-surface-sunken"
              >
                <DownloadIcon className="h-4 w-4" />
                Unduh
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsReprint(true);
                  setTimeout(() => window.print(), 50);
                }}
                className="col-span-2 inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] bg-ink-primary px-3 text-xs font-semibold text-white hover:bg-ink-secondary"
              >
                <PrinterIcon className="h-4 w-4" />
                Cetak Thermal 58 mm
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
