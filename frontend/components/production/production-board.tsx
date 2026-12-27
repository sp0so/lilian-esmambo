"use client";

import { useMemo, useState } from "react";
import type { PreOrder, ProductVariant } from "@database/types";
import {
  INITIAL_PREORDERS,
  INITIAL_VARIANTS,
  calculateProductionSummary,
  getFreeStock,
} from "@backend";
import {
  FLAVOR_STYLES,
  PREORDER_STATUS_STYLES,
  cn,
  formatRupiah,
  formatTanggalWIB,
} from "@/lib/utils";
import { buildPreOrderReadyWaUrl } from "@/lib/whatsapp";
import { AppShell } from "@/components/layout/app-shell";
import { CheckIcon, LockIcon, MessageCircleIcon, PlusIcon } from "@/components/ui/icons";

export function ProductionBoard() {
  const [variants, setVariants] = useState<ProductVariant[]>(INITIAL_VARIANTS);
  const [orders, setOrders] = useState<PreOrder[]>(INITIAL_PREORDERS);
  const [produceInputs, setProduceInputs] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");

  const summary = useMemo(
    () => calculateProductionSummary(variants, orders),
    [variants, orders],
  );

  function handleRecordProduction(variantId: string) {
    const addQty = Math.max(0, Number.parseInt(produceInputs[variantId] || "0", 10) || 0);
    if (addQty <= 0) return;
    const target = variants.find((v) => v.id === variantId);
    setVariants((prev) =>
      prev.map((v) =>
        v.id === variantId ? { ...v, physicalQty: v.physicalQty + addQty } : v,
      ),
    );
    setProduceInputs((prev) => ({ ...prev, [variantId]: "" }));
    setNotice(`Hasil produksi ${target?.name ?? ""} +${addQty} pcs dicatat dan stok diperbarui.`);
  }

  function handleTogglePacked(orderId: string, variantId: string) {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        return {
          ...order,
          items: order.items.map((item) =>
            item.variantId === variantId ? { ...item, packed: !item.packed } : item,
          ),
        };
      }),
    );
  }

  function canMarkReady(order: PreOrder): boolean {
    if (order.status !== "Diproses") return false;
    const allPacked = order.items.every((i) => i.packed);
    if (!allPacked) return false;
    return order.items.every((item) => {
      const v = variants.find((vr) => vr.id === item.variantId);
      return v ? getFreeStock(v) >= item.qty : false;
    });
  }

  function handleMarkReady(orderId: string) {
    const target = orders.find((o) => o.id === orderId);
    if (!target || !canMarkReady(target)) return;

    // Sisihkan stok (reservedQty naik, physicalQty belum turun hingga Selesai)
    setVariants((prev) =>
      prev.map((v) => {
        const line = target.items.find((i) => i.variantId === v.id);
        if (!line) return v;
        return { ...v, reservedQty: v.reservedQty + line.qty };
      }),
    );

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: "Siap Diambil" } : o)),
    );
    setNotice(`Pesanan ${target.orderCode} ditandai Siap Diambil dan stok telah disisihkan.`);
  }

  function handleCompleteOrder(orderId: string) {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.status !== "Siap Diambil") return;

    setVariants((prev) =>
      prev.map((v) => {
        const line = target.items.find((i) => i.variantId === v.id);
        if (!line) return v;
        return {
          ...v,
          physicalQty: Math.max(0, v.physicalQty - line.qty),
          reservedQty: Math.max(0, v.reservedQty - line.qty),
        };
      }),
    );
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: "Selesai", paymentStatus: "Lunas" } : o,
      ),
    );
    setNotice(
      `Pesanan ${target.orderCode} selesai & lunas. Stok fisik dikurangi dan struk siap diterbitkan.`,
    );
  }

  function handleChatClicked(orderId: string) {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              lastChatClickedBy: "Staf A",
              lastChatClickedAt: new Date().toISOString(),
            }
          : o,
      ),
    );
  }

  return (
    <AppShell
      role="staf"
      title="Produksi & Persiapan Pesanan"
      subtitle="Rekap kebutuhan produksi otomatis dan daftar pengemasan berdasarkan jadwal ambil terdekat."
    >
      <div className="mb-5 flex items-center gap-2.5 rounded-[12px] border border-border-default bg-surface-tinted px-4 py-3 text-xs text-ink-secondary">
        <LockIcon className="h-4 w-4 shrink-0 text-ink-muted" />
        <span>
          <strong>Akses RBAC:</strong> Input, ubah, dan pembatalan pre-order hanya milik{" "}
          <strong>Owner</strong>. Staf dapat mencatat hasil produksi, mencentang kemasan, menandai{" "}
          <em>Siap Diambil</em>, menghubungi reseller, dan menyerahkan pesanan.
        </span>
      </div>

      {notice && (
        <div
          role="status"
          className="mb-5 flex items-center justify-between gap-3 rounded-[10px] bg-pandan-soft px-4 py-3 text-sm font-medium text-pandan-action"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-xs font-semibold underline"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Rekap Produksi */}
      <section className="rounded-[14px] border border-border-default bg-surface p-5">
        <h2 className="text-lg font-semibold text-ink-primary">Rekap Produksi (Hari Ini)</h2>
        <p className="mt-1 text-xs text-ink-muted">
          Rumus: <strong>Harus dibuat = max(0, total pesanan Diproses − stok bebas)</strong>
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-border-default text-xs font-semibold text-ink-muted">
                <th className="py-2.5 pr-4">Varian</th>
                <th className="py-2.5 px-3 text-right">Dipesan</th>
                <th className="py-2.5 px-3 text-right">Stok bebas</th>
                <th className="py-2.5 px-3 text-right">Harus dibuat</th>
                <th className="py-2.5 pl-4 text-right">Catat Hasil Produksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default tabular-nums">
              {summary.map((row) => {
                const flavor = FLAVOR_STYLES[row.flavorKey];
                return (
                  <tr key={row.variantId}>
                    <td className="py-3 pr-4">
                      <span className="inline-flex items-center gap-2 font-medium">
                        <span className={cn("h-2.5 w-2.5 rounded-full", flavor.dot)} />
                        {row.variantName}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">{row.orderedQty}</td>
                    <td className="py-3 px-3 text-right">{row.freeStock}</td>
                    <td className="py-3 px-3 text-right">
                      <span
                        className={cn(
                          "inline-block rounded-[6px] px-2 py-0.5 text-xs font-semibold",
                          row.toProduceQty > 0
                            ? "bg-status-warning-soft text-status-warning"
                            : "bg-pandan-soft text-pandan-action",
                        )}
                      >
                        {row.toProduceQty} pcs
                      </span>
                    </td>
                    <td className="py-3 pl-4">
                      <div className="flex items-center justify-end gap-2">
                        <input
                          type="number"
                          min={1}
                          placeholder={row.toProduceQty > 0 ? String(row.toProduceQty) : "0"}
                          aria-label={`Hasil produksi ${row.variantName}`}
                          value={produceInputs[row.variantId] ?? ""}
                          onChange={(e) =>
                            setProduceInputs((prev) => ({
                              ...prev,
                              [row.variantId]: e.target.value,
                            }))
                          }
                          className="h-9 w-20 rounded-[8px] border border-border-default px-2 text-right text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => handleRecordProduction(row.variantId)}
                          className="inline-flex h-9 items-center gap-1 rounded-[8px] bg-pandan-action px-3 text-xs font-semibold text-white hover:bg-pandan-action-hover"
                        >
                          <PlusIcon className="h-3.5 w-3.5" />
                          Catat
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Daftar Persiapan Pesanan */}
      <section className="mt-6">
        <h2 className="text-lg font-semibold text-ink-primary">Daftar Persiapan Pesanan</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {orders.map((order) => {
            const readyAllowed = canMarkReady(order);
            const remainingPay = Math.max(0, order.totalAmount - order.downPayment);
            return (
              <article
                key={order.id}
                className="flex flex-col rounded-[14px] border border-border-default bg-surface p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-ink-muted">{order.orderCode}</p>
                    <h3 className="text-base font-semibold text-ink-primary">
                      {order.resellerName}
                    </h3>
                    <p className="text-xs text-ink-secondary tabular-nums">
                      Jadwal ambil: {formatTanggalWIB(order.pickupAt)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={cn(
                        "rounded-[6px] px-2.5 py-1 text-xs font-semibold",
                        PREORDER_STATUS_STYLES[order.status],
                      )}
                    >
                      {order.status}
                    </span>
                    <span className="text-[11px] font-medium text-ink-muted tabular-nums">
                      {order.paymentStatus} · Sisa {formatRupiah(remainingPay)}
                    </span>
                  </div>
                </div>

                {order.notes && (
                  <p className="mt-3 rounded-[8px] bg-surface-tinted px-3 py-2 text-xs text-ink-secondary">
                    Catatan: {order.notes}
                  </p>
                )}

                <ul className="mt-4 space-y-2 border-t border-border-default pt-3">
                  {order.items.map((item) => {
                    const variant = variants.find((v) => v.id === item.variantId);
                    const free = variant ? getFreeStock(variant) : 0;
                    const enough = order.status !== "Diproses" || free >= item.qty;
                    return (
                      <li
                        key={item.variantId}
                        className="flex items-center justify-between gap-3 rounded-[8px] bg-canvas px-3 py-2"
                      >
                        <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                          <input
                            type="checkbox"
                            checked={item.packed}
                            disabled={order.status !== "Diproses"}
                            onChange={() => handleTogglePacked(order.id, item.variantId)}
                            className="h-4 w-4 accent-pandan-action"
                          />
                          <span className={cn(item.packed && "text-ink-muted line-through")}>
                            {item.variantName}
                          </span>
                        </label>
                        <div className="text-right text-xs tabular-nums">
                          <span className="font-semibold text-ink-primary">{item.qty} pcs</span>
                          {!enough && (
                            <span className="ml-2 font-semibold text-status-danger">
                              Kurang {item.qty - free}
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-4 flex flex-wrap gap-2">
                  {order.status === "Diproses" && (
                    <button
                      type="button"
                      disabled={!readyAllowed}
                      onClick={() => handleMarkReady(order.id)}
                      className={cn(
                        "inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[10px] px-4 text-sm font-semibold transition-colors",
                        readyAllowed
                          ? "bg-pandan-action text-white hover:bg-pandan-action-hover"
                          : "cursor-not-allowed bg-surface-sunken text-ink-muted",
                      )}
                    >
                      <CheckIcon className="h-4 w-4" />
                      Tandai Siap
                    </button>
                  )}

                  {order.status === "Siap Diambil" && (
                    <>
                      <a
                        href={buildPreOrderReadyWaUrl(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => handleChatClicked(order.id)}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-pandan-action px-4 text-sm font-semibold text-white hover:bg-pandan-action-hover"
                      >
                        <MessageCircleIcon className="h-4 w-4" />
                        Chat Reseller
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCompleteOrder(order.id)}
                        className="h-11 flex-1 rounded-[10px] bg-ink-primary px-4 text-sm font-semibold text-white hover:bg-ink-secondary"
                      >
                        Selesai & Lunas
                      </button>
                    </>
                  )}
                </div>

                {order.lastChatClickedAt && (
                  <p className="mt-2 text-[11px] text-ink-muted">
                    Terakhir klik Chat Reseller oleh {order.lastChatClickedBy} pada{" "}
                    {formatTanggalWIB(order.lastChatClickedAt)}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </AppShell>
  );
}
