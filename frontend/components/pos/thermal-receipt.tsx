import type { Sale } from "@database/types";
import { SITE_CONFIG } from "@backend/services/demo-store";
import { formatRupiah, formatTanggalWIB } from "@/lib/utils";

export function ThermalReceipt({
  sale,
  isReprinted = false,
}: {
  sale: Sale;
  isReprinted?: boolean;
}) {
  const isCancelled = sale.status === "Cancelled";
  const showReprint = isReprinted || Boolean(sale.isReprinted);

  return (
    <div className="thermal-receipt mx-auto w-full max-w-[290px] rounded-[10px] border border-border-default bg-surface p-5 font-mono text-[12px] leading-relaxed text-ink-primary">
      {isCancelled && (
        <div className="mb-3 rounded-[6px] bg-status-danger-soft px-2 py-1 text-center font-sans text-xs font-bold tracking-wider text-status-danger">
          DIBATALKAN
        </div>
      )}
      {showReprint && !isCancelled && (
        <div className="mb-3 rounded-[6px] bg-status-info-soft px-2 py-1 text-center font-sans text-xs font-bold tracking-wider text-status-info">
          CETAK ULANG
        </div>
      )}

      <div className="text-center">
        <p className="text-[14px] font-semibold tracking-wide">
          {SITE_CONFIG.brandName.toUpperCase()}
        </p>
        <p className="mt-0.5 text-[11px] text-ink-secondary">
          {SITE_CONFIG.address}
        </p>
        <p className="text-[11px] text-ink-secondary">
          WA: {SITE_CONFIG.whatsappDisplay}
        </p>
      </div>

      <div className="my-3 border-t border-dashed border-border-strong" />

      <div className="space-y-0.5 text-[11px] tabular-nums">
        <div className="flex justify-between">
          <span className="text-ink-muted">Kode</span>
          <span className="font-semibold">{sale.saleCode}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-ink-muted">Waktu</span>
          <span>{formatTanggalWIB(sale.createdAt)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-ink-muted">Kasir</span>
          <span>{sale.cashierName}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-ink-muted">Pembeli</span>
          <span className="max-w-[155px] truncate text-right">
            {sale.customerName}
          </span>
        </div>
      </div>

      <div className="my-3 border-t border-dashed border-border-strong" />

      <div className="space-y-1.5 tabular-nums">
        {sale.items.map((item) => (
          <div key={item.variantId} className="flex justify-between gap-2">
            <div>
              <p className="font-medium">{item.variantName}</p>
              <p className="text-[11px] text-ink-muted">
                {item.qty} x {item.unitPrice.toLocaleString("id-ID")}
              </p>
            </div>
            <p className="self-end font-medium">
              {(item.qty * item.unitPrice).toLocaleString("id-ID")}
            </p>
          </div>
        ))}
      </div>

      <div className="my-3 border-t border-dashed border-border-strong" />

      <div className="space-y-1 tabular-nums">
        <div className="flex justify-between">
          <span>Total pcs</span>
          <span className="font-semibold">{sale.totalPcs} pcs</span>
        </div>
        {sale.discount > 0 && (
          <div className="flex justify-between text-ink-secondary">
            <span>Diskon</span>
            <span>-{formatRupiah(sale.discount)}</span>
          </div>
        )}
        <div className="flex justify-between text-[13px] font-semibold">
          <span>TOTAL</span>
          <span>{formatRupiah(sale.totalAmount)}</span>
        </div>
        {sale.downPayment > 0 && (
          <div className="flex justify-between text-ink-secondary">
            <span>DP</span>
            <span>{formatRupiah(sale.downPayment)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span>{sale.paymentMethod}</span>
          <span>{formatRupiah(sale.amountPaid)}</span>
        </div>
        {sale.changeAmount > 0 && (
          <div className="flex justify-between">
            <span>Kembali</span>
            <span>{formatRupiah(sale.changeAmount)}</span>
          </div>
        )}
        <div className="flex justify-between pt-1 text-[11px] text-ink-muted">
          <span>Status</span>
          <span className="font-semibold text-ink-primary">{sale.status}</span>
        </div>
      </div>

      {isCancelled && sale.cancelReason && (
        <div className="mt-3 rounded-[6px] bg-status-danger-soft/70 p-2 font-sans text-[11px] text-status-danger">
          Alasan batal: {sale.cancelReason}
        </div>
      )}

      <div className="my-3 border-t border-dashed border-border-strong" />
      <p className="text-center text-[11px] text-ink-secondary">
        Terima kasih sudah berbelanja di {SITE_CONFIG.brandName}
      </p>
    </div>
  );
}
