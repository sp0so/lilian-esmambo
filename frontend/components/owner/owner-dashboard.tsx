"use client";

import { useMemo, useState } from "react";
import type { PreOrder, Reseller } from "@database/types";
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_EXPENSES,
  INITIAL_PREORDERS,
  INITIAL_RESELLERS,
  INITIAL_SALES,
  INITIAL_VARIANTS,
  calculateProfitSummary,
  getFreeStock,
} from "@backend";
import {
  FLAVOR_STYLES,
  PREORDER_STATUS_STYLES,
  cn,
  formatRupiah,
  formatTanggalWIB,
} from "@/lib/utils";
import { AppShell } from "@/components/layout/app-shell";
import { PlusIcon } from "@/components/ui/icons";

const PERIODS = ["Hari ini", "7 hari", "30 hari", "Bulan ini"] as const;

export function OwnerDashboard() {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>("Hari ini");
  const [orders, setOrders] = useState<PreOrder[]>(INITIAL_PREORDERS);
  const [resellers, setResellers] = useState<Reseller[]>(INITIAL_RESELLERS);
  const [auditLogs, setAuditLogs] = useState(INITIAL_AUDIT_LOGS);

  // Create Pre-Order form state (Owner Only)
  const [poResellerId, setPoResellerId] = useState(
    INITIAL_RESELLERS.find((r) => r.status === "Active")?.id ?? "",
  );
  const [poMangga, setPoMangga] = useState("20");
  const [poCokelat, setPoCokelat] = useState("30");
  const [poDp, setPoDp] = useState("40000");
  const [poNotes, setPoNotes] = useState("");
  const [poError, setPoError] = useState("");

  const activeResellers = useMemo(
    () => resellers.filter((r) => r.status === "Active"),
    [resellers],
  );

  const profit = useMemo(
    () => calculateProfitSummary(INITIAL_SALES, INITIAL_EXPENSES),
    [],
  );

  const lowStockVariants = useMemo(
    () => INITIAL_VARIANTS.filter((v) => getFreeStock(v) <= v.minStock),
    [],
  );

  const maxStock = useMemo(
    () => Math.max(...INITIAL_VARIANTS.map((v) => v.physicalQty), 1),
    [],
  );

  function handleCreatePreOrder(e: React.FormEvent) {
    e.preventDefault();
    setPoError("");
    const reseller = activeResellers.find((r) => r.id === poResellerId);
    const manggaQty = Math.max(0, Number.parseInt(poMangga || "0", 10) || 0);
    const cokelatQty = Math.max(0, Number.parseInt(poCokelat || "0", 10) || 0);
    const totalPcs = manggaQty + cokelatQty;

    if (!reseller) {
      setPoError("Pilih reseller berstatus Active terlebih dahulu.");
      return;
    }
    if (totalPcs <= 0) {
      setPoError("Total jumlah pre-order minimal 1 pcs.");
      return;
    }

    const items = [
      manggaQty > 0
        ? { variantId: "var-mangga", variantName: "Mangga", flavorKey: "mangga" as const, qty: manggaQty, unitPrice: 1600, packed: false }
        : null,
      cokelatQty > 0
        ? { variantId: "var-cokelat", variantName: "Cokelat", flavorKey: "cokelat" as const, qty: cokelatQty, unitPrice: 1600, packed: false }
        : null,
    ].filter((x): x is NonNullable<typeof x> => x !== null);

    const totalAmount = items.reduce((s, i) => s + i.qty * i.unitPrice, 0);
    const downPayment = Math.max(0, Number.parseInt(poDp || "0", 10) || 0);
    const orderCode = `PO-20261227-00${orders.length + 3}`;

    const newOrder: PreOrder = {
      id: `po-${Date.now()}`,
      orderCode,
      resellerId: reseller.id,
      resellerName: reseller.name,
      resellerWhatsapp: reseller.whatsapp,
      pickupAt: new Date(Date.now() + 4 * 3600 * 1000).toISOString(),
      items,
      totalPcs,
      totalAmount,
      downPayment,
      paymentStatus: downPayment >= totalAmount ? "Lunas" : downPayment > 0 ? "DP" : "Belum Bayar",
      status: "Diproses",
      notes: poNotes.trim() || undefined,
      createdBy: "Owner",
      createdAt: new Date().toISOString(),
    };

    setOrders((prev) => [newOrder, ...prev]);
    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        actor: "Owner",
        role: "owner",
        module: "Pre-Order",
        action: "Input Pre-Order",
        detail: `Input ${orderCode} untuk ${reseller.name} (${totalPcs} pcs).`,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    setPoNotes("");
  }

  function handleApproveReseller(id: string, nextStatus: "Active" | "Rejected") {
    const target = resellers.find((r) => r.id === id);
    setResellers((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r)),
    );
    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        actor: "Owner",
        role: "owner",
        module: "Reseller",
        action: nextStatus === "Active" ? "Setujui Reseller" : "Tolak Reseller",
        detail: `${target?.name ?? id} diubah ke status ${nextStatus}.`,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  }

  return (
    <AppShell
      role="owner"
      title="Overview Owner & Manajemen Pre-Order"
      subtitle="Ringkasan penjualan, laba bersih dari HPP & operasional, input pre-order khusus Owner, serta audit log."
    >
      {/* Filter Periode */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {PERIODS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setPeriod(p)}
            className={cn(
              "h-9 rounded-full px-3.5 text-xs font-semibold transition-colors",
              period === p
                ? "bg-ink-primary text-white"
                : "border border-border-default bg-surface text-ink-secondary hover:bg-surface-tinted",
            )}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Ringkasan Keuangan & Penjualan */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 tabular-nums">
        <div className="rounded-[14px] border border-border-default bg-surface p-5">
          <p className="text-xs font-medium text-ink-muted">Pendapatan Bersih ({period})</p>
          <p className="mt-1.5 text-2xl font-bold text-ink-primary">
            {formatRupiah(profit.netRevenue)}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            {profit.totalTransactions} transaksi · {profit.totalPcsSold} pcs terjual
          </p>
        </div>
        <div className="rounded-[14px] border border-border-default bg-surface p-5">
          <p className="text-xs font-medium text-ink-muted">Laba Kotor (setelah HPP)</p>
          <p className="mt-1.5 text-2xl font-bold text-pandan-action">
            {formatRupiah(profit.grossProfit)}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">HPP: {formatRupiah(profit.totalHpp)}</p>
        </div>
        <div className="rounded-[14px] border border-border-default bg-surface p-5">
          <p className="text-xs font-medium text-ink-muted">Laba Bersih</p>
          <p className="mt-1.5 text-2xl font-bold text-ink-primary">
            {formatRupiah(profit.netProfit)}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            Biaya operasional: {formatRupiah(profit.operatingExpenses)}
          </p>
        </div>
        <div className="rounded-[14px] border border-border-default bg-surface p-5">
          <p className="text-xs font-medium text-ink-muted">Stok Menipis / Habis</p>
          <p className="mt-1.5 text-2xl font-bold text-status-warning">
            {lowStockVariants.length} varian
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            {lowStockVariants.map((v) => v.name).join(", ") || "Semua aman"}
          </p>
        </div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-12">
        {/* Form Input Pre-Order (Eksklusif Owner) */}
        <section className="rounded-[14px] border border-border-default bg-surface p-5 xl:col-span-5">
          <h2 className="text-lg font-semibold text-ink-primary">
            Input Pre-Order WhatsApp (Owner)
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Pesanan reseller masuk lewat WhatsApp dan hanya Owner yang dapat menginput ke sistem.
          </p>
          <form onSubmit={handleCreatePreOrder} className="mt-4 space-y-3">
            <div>
              <label htmlFor="po-rsl" className="mb-1 block text-xs font-semibold">
                Reseller Aktif
              </label>
              <select
                id="po-rsl"
                value={poResellerId}
                onChange={(e) => setPoResellerId(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-border-default bg-surface px-3 text-sm"
              >
                {activeResellers.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.area})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="po-mng" className="mb-1 block text-xs font-semibold">
                  Mangga (pcs)
                </label>
                <input
                  id="po-mng"
                  type="number"
                  min={0}
                  value={poMangga}
                  onChange={(e) => setPoMangga(e.target.value)}
                  className="h-10 w-full rounded-[10px] border border-border-default px-2.5 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="po-ckl" className="mb-1 block text-xs font-semibold">
                  Cokelat (pcs)
                </label>
                <input
                  id="po-ckl"
                  type="number"
                  min={0}
                  value={poCokelat}
                  onChange={(e) => setPoCokelat(e.target.value)}
                  className="h-10 w-full rounded-[10px] border border-border-default px-2.5 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="po-dp" className="mb-1 block text-xs font-semibold">
                  DP (Rp)
                </label>
                <input
                  id="po-dp"
                  type="number"
                  min={0}
                  value={poDp}
                  onChange={(e) => setPoDp(e.target.value)}
                  className="h-10 w-full rounded-[10px] border border-border-default px-2.5 text-sm tabular-nums"
                />
              </div>
            </div>
            <div>
              <label htmlFor="po-notes" className="mb-1 block text-xs font-semibold">
                Catatan jadwal ambil
              </label>
              <input
                id="po-notes"
                value={poNotes}
                onChange={(e) => setPoNotes(e.target.value)}
                placeholder="Mis. pisah kantong per 30 pcs"
                className="h-10 w-full rounded-[10px] border border-border-default px-3 text-sm"
              />
            </div>
            {poError && (
              <p role="alert" className="text-xs font-medium text-status-danger">
                {poError}
              </p>
            )}
            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-[10px] bg-pandan-action text-sm font-semibold text-white hover:bg-pandan-action-hover"
            >
              <PlusIcon className="h-4 w-4" />
              Simpan Pre-Order
            </button>
          </form>

          <div className="mt-5 border-t border-border-default pt-4">
            <h3 className="text-sm font-semibold text-ink-primary">Daftar Pre-Order Aktif</h3>
            <ul className="mt-2.5 space-y-2">
              {orders.map((order) => (
                <li
                  key={order.id}
                  className="flex items-center justify-between gap-2 rounded-[10px] bg-surface-tinted px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-ink-primary">{order.resellerName}</p>
                    <p className="text-ink-muted tabular-nums">
                      {order.orderCode} · {order.totalPcs} pcs · {formatRupiah(order.totalAmount)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "rounded-[6px] px-2 py-0.5 font-semibold",
                      PREORDER_STATUS_STYLES[order.status],
                    )}
                  >
                    {order.status}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Grafik Stok & Persetujuan Reseller + Audit Log */}
        <div className="space-y-6 xl:col-span-7">
          <section className="rounded-[14px] border border-border-default bg-surface p-5">
            <h2 className="text-lg font-semibold text-ink-primary">Distribusi Stok per Varian</h2>
            <div className="mt-4 space-y-3 tabular-nums">
              {INITIAL_VARIANTS.map((v) => {
                const flavor = FLAVOR_STYLES[v.flavorKey];
                const pct = Math.round((v.physicalQty / maxStock) * 100);
                return (
                  <div key={v.id} className="grid grid-cols-[110px_1fr_70px] items-center gap-3 text-sm">
                    <span className="truncate font-medium text-ink-primary">{v.name}</span>
                    <div className="h-3 overflow-hidden rounded-full bg-surface-sunken">
                      <div
                        className={cn("h-full rounded-full transition-all duration-300", flavor.dot)}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-right text-xs font-semibold text-ink-secondary">
                      {v.physicalQty} pcs
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-[14px] border border-border-default bg-surface p-5">
            <h2 className="text-lg font-semibold text-ink-primary">Permohonan & Daftar Reseller</h2>
            <div className="mt-3 divide-y divide-border-default text-sm">
              {resellers.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold text-ink-primary">{r.name}</p>
                    <p className="text-xs text-ink-muted">
                      {r.area} · {r.businessType ?? "Mitra"} · {r.status}
                    </p>
                  </div>
                  {r.status === "Pending" ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleApproveReseller(r.id, "Active")}
                        className="h-9 rounded-[8px] bg-pandan-action px-3 text-xs font-semibold text-white hover:bg-pandan-action-hover"
                      >
                        Setujui
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApproveReseller(r.id, "Rejected")}
                        className="h-9 rounded-[8px] bg-status-danger-soft px-3 text-xs font-semibold text-status-danger hover:opacity-90"
                      >
                        Tolak
                      </button>
                    </div>
                  ) : (
                    <span className="rounded-[6px] bg-surface-tinted px-2.5 py-1 text-xs font-semibold text-ink-secondary tabular-nums">
                      {r.totalTransactions} trx · {formatRupiah(r.totalSpend)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[14px] border border-border-default bg-surface p-5">
            <h2 className="text-lg font-semibold text-ink-primary">Audit Log Terbaru</h2>
            <ul className="mt-3 space-y-2 text-xs">
              {auditLogs.slice(0, 6).map((log) => (
                <li
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] bg-canvas px-3 py-2"
                >
                  <div>
                    <span className="font-semibold text-ink-primary">[{log.module}]</span>{" "}
                    <span className="text-ink-secondary">{log.detail}</span>
                  </div>
                  <span className="text-ink-muted tabular-nums">
                    {log.actor} · {formatTanggalWIB(log.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
