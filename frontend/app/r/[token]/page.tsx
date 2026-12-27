import { Suspense } from "react";
import Link from "next/link";
import { INITIAL_SALES } from "@backend";
import { ThermalReceipt } from "@/components/pos/thermal-receipt";
import { ArrowLeftIcon } from "@/components/ui/icons";

async function ReceiptContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const matched =
    INITIAL_SALES.find((s) => s.receiptToken === token) ?? INITIAL_SALES[0];

  // Sanitize: never expose unitHpp on public receipt links
  const safeSale = {
    ...matched,
    items: matched.items.map((item) => ({ ...item, unitHpp: 0 })),
  };

  return <ThermalReceipt sale={safeSale} />;
}

export default function PublicReceiptPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <div className="min-h-screen bg-surface-tinted px-4 py-10">
      <div className="mx-auto max-w-md">
        <div className="no-print mb-5 text-center">
          <p className="text-sm font-semibold text-ink-primary">Struk Digital Resmi</p>
          <p className="mt-1 text-xs text-ink-muted">
            Tautan baca-saja tanpa data HPP atau informasi internal.
          </p>
        </div>

        <Suspense
          fallback={
            <div
              role="status"
              aria-label="Memuat struk"
              className="mx-auto h-80 w-full max-w-[290px] animate-pulse rounded-[10px] bg-surface-sunken"
            />
          }
        >
          <ReceiptContent params={params} />
        </Suspense>

        <div className="no-print mt-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-border-default bg-surface px-4 text-sm font-semibold text-ink-primary hover:bg-surface-sunken"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Ke Lilian Es Mambo
          </Link>
        </div>
      </div>
    </div>
  );
}
