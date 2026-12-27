"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ProductCategory, ProductVariant } from "@database/types";
import {
  INITIAL_FAQS,
  INITIAL_TESTIMONIALS,
  INITIAL_VARIANTS,
  SITE_CONFIG,
  getFreeStock,
} from "@backend";
import { FLAVOR_STYLES, cn, formatRupiah, normalizeWhatsAppNumber } from "@/lib/utils";
import {
  buildCustomerProductWaUrl,
  buildGeneralWaUrl,
  buildResellerOrderWaUrl,
} from "@/lib/whatsapp";
import { EsMamboPouch } from "@/components/ui/es-mambo-art";
import {
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  CopyIcon,
  MapPinIcon,
  MenuIcon,
  MessageCircleIcon,
  SearchIcon,
  SnowflakeIcon,
  XIcon,
} from "@/components/ui/icons";

const CATEGORIES: Array<"Semua" | ProductCategory> = [
  "Semua",
  "Buah",
  "Cokelat",
  "Susu",
  "Spesial",
];

const FLAVOR_STRIP = [
  { name: "Mangga", bg: "bg-mangga-soft", text: "text-[#78350f]", dot: "bg-mangga-primary" },
  { name: "Stroberi", bg: "bg-stroberi-soft", text: "text-[#9f1239]", dot: "bg-brand-pink" },
  { name: "Melon", bg: "bg-melon-soft", text: "text-melon-flavor", dot: "bg-[#22c55e]" },
  { name: "Cokelat", bg: "bg-cokelat-soft", text: "text-cokelat-flavor", dot: "bg-cokelat-flavor" },
  { name: "Alpukat", bg: "bg-alpukat-soft", text: "text-alpukat-flavor", dot: "bg-[#65a30d]" },
  { name: "Susu Vanilla", bg: "bg-susu-soft", text: "text-susu-flavor", dot: "bg-[#0284c7]" },
];

export function LandingPage() {
  const [selectedCategory, setSelectedCategory] = useState<"Semua" | ProductCategory>("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [showResellerPrice, setShowResellerPrice] = useState(SITE_CONFIG.showResellerPricePublic);
  const [detailVariant, setDetailVariant] = useState<ProductVariant | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string>(INITIAL_FAQS[0]?.id ?? "");
  const [copiedWa, setCopiedWa] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [resellerForm, setResellerForm] = useState({
    name: "",
    whatsapp: "",
    address: "",
    area: "",
    businessType: "",
    estimatedPcs: "50",
    notes: "",
  });
  const [formError, setFormError] = useState("");
  const [formSubmitted, setFormSubmitted] = useState(false);

  const publishedVariants = useMemo(
    () =>
      INITIAL_VARIANTS.filter((v) => v.isActive && v.publishStatus === "published"),
    [],
  );

  const filteredVariants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedVariants.filter((v) => {
      const matchCat = selectedCategory === "Semua" || v.category === selectedCategory;
      const matchQuery =
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [publishedVariants, selectedCategory, searchQuery]);

  async function handleCopyWa() {
    try {
      await navigator.clipboard.writeText(SITE_CONFIG.whatsappDisplay);
      setCopiedWa(true);
      setTimeout(() => setCopiedWa(false), 2000);
    } catch {
      setCopiedWa(false);
    }
  }

  function handleResellerSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!resellerForm.name.trim() || !resellerForm.whatsapp.trim() || !resellerForm.area.trim()) {
      setFormError("Nama lengkap, nomor WhatsApp, dan wilayah pemasaran wajib diisi.");
      return;
    }
    const normalized = normalizeWhatsAppNumber(resellerForm.whatsapp);
    if (normalized.length < 10) {
      setFormError("Masukkan nomor WhatsApp yang valid, contoh: 081234567890.");
      return;
    }
    setFormSubmitted(true);
  }

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-border-default/80 bg-canvas/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-pink text-white shadow-pink-soft">
              <SnowflakeIcon className="h-5 w-5" />
            </span>
            <span>{SITE_CONFIG.brandName}</span>
          </Link>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-6 text-[15px] font-medium text-ink-secondary md:flex">
            <a href="#katalog" className="transition-colors hover:text-brand-pink">
              Katalog
            </a>
            <a href="#harga" className="transition-colors hover:text-brand-pink">
              Harga
            </a>
            <a href="#kemitraan" className="transition-colors hover:text-brand-pink">
              Kemitraan
            </a>
            <a href="#faq" className="transition-colors hover:text-brand-pink">
              FAQ
            </a>
            <a href="#kontak" className="transition-colors hover:text-brand-pink">
              Kontak
            </a>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <Link
              href="/login"
              className="rounded-full px-3.5 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-tinted hover:text-brand-pink"
            >
              Login Staf
            </Link>
            <a
              href={buildGeneralWaUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-pandan-action px-5 text-sm font-semibold text-white transition-all hover:bg-pandan-action-hover active:scale-[0.97]"
            >
              <MessageCircleIcon className="h-4 w-4" />
              WhatsApp
            </a>
          </div>

          <button
            type="button"
            aria-label="Buka menu navigasi"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border-default bg-surface text-ink-primary md:hidden"
          >
            {mobileMenuOpen ? <XIcon /> : <MenuIcon />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-border-default bg-surface px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-1 text-[15px] font-medium">
              <a href="#katalog" onClick={() => setMobileMenuOpen(false)} className="rounded-[12px] px-3 py-2.5 hover:bg-surface-tinted">
                Katalog Produk
              </a>
              <a href="#harga" onClick={() => setMobileMenuOpen(false)} className="rounded-[12px] px-3 py-2.5 hover:bg-surface-tinted">
                Harga & Paket
              </a>
              <a href="#kemitraan" onClick={() => setMobileMenuOpen(false)} className="rounded-[12px] px-3 py-2.5 hover:bg-surface-tinted">
                Kemitraan Reseller
              </a>
              <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="rounded-[12px] px-3 py-2.5 hover:bg-surface-tinted">
                FAQ
              </a>
              <a href="#kontak" onClick={() => setMobileMenuOpen(false)} className="rounded-[12px] px-3 py-2.5 hover:bg-surface-tinted">
                Kontak & Lokasi
              </a>
              <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="rounded-[12px] px-3 py-2.5 text-ink-secondary hover:bg-surface-tinted">
                Login Owner / Staf
              </Link>
              <a
                href={buildGeneralWaUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-pandan-action px-4 text-sm font-semibold text-white"
              >
                <MessageCircleIcon className="h-4 w-4" />
                Pesan via WhatsApp
              </a>
            </nav>
          </div>
        )}
      </header>

      <main>
        {/* 1. Hero Pembuka Cerah & Ramah (Pink Base) */}
        <section className="mx-auto max-w-[1200px] px-4 pb-12 pt-8 sm:px-6 lg:px-8 lg:pb-16 lg:pt-12">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="animate-hero-arrive lg:col-span-6">
              <h1 className="font-display text-[clamp(2.45rem,5vw,4rem)] font-bold leading-[1.04] tracking-[-0.025em] text-ink-primary">
                Manisnya segar, bikin hari langsung{" "}
                <span className="text-brand-pink">ceria lagi.</span>
              </h1>
              <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-ink-secondary">
                Es mambo buah asli dalam kemasan rapat 100 ml dengan 6 rasa favorit keluarga.
                Cocok dinikmati bareng di rumah atau jadi stok jualan laris untuk warung & kantin.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#katalog"
                  className="inline-flex h-12 items-center justify-center rounded-full bg-brand-pink px-7 text-[15px] font-semibold text-white shadow-pink-soft transition-all hover:bg-brand-pink-hover active:scale-[0.97]"
                >
                  Pilih Varian Rasa
                </a>
                <a
                  href={buildGeneralWaUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-pandan-action px-6 text-[15px] font-semibold text-white transition-all hover:bg-pandan-action-hover active:scale-[0.97]"
                >
                  <MessageCircleIcon className="h-4 w-4" />
                  Pesan via WhatsApp
                </a>
              </div>

              <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-4 border-t border-border-default pt-6 tabular-nums">
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Mulai dari</dt>
                  <dd className="mt-0.5 font-display text-xl font-bold text-ink-primary">
                    Rp 2.000<span className="font-sans text-xs font-normal text-ink-muted"> / pcs</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Harga reseller</dt>
                  <dd className="mt-0.5 font-display text-xl font-bold text-brand-pink">
                    Rp 1.600<span className="font-sans text-xs font-normal text-ink-muted"> / pcs</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-ink-muted">Tahan di freezer</dt>
                  <dd className="mt-0.5 font-display text-xl font-bold text-ink-primary">3 bulan</dd>
                </div>
              </dl>
            </div>

            {/* Colorful Pink Stage Visual */}
            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#ff92b6] via-[#ff6a9c] to-[#e12d6c] p-5 sm:p-8">
                {/* Soft playful decorative circles */}
                <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-mangga-primary/45" />
                <div aria-hidden="true" className="pointer-events-none absolute -bottom-12 -left-10 h-44 w-44 rounded-full bg-[#ffffff]/25" />

                <div className="relative grid grid-cols-3 gap-3 sm:gap-4">
                  <div className="animate-float-gentle flex flex-col items-center rounded-[20px] bg-surface/95 p-3 pt-4 shadow-ambient">
                    <EsMamboPouch flavor="mangga" className="h-28 w-auto sm:h-36" />
                    <span className="mt-2 rounded-full bg-mangga-soft px-2.5 py-0.5 text-xs font-semibold text-[#78350f]">
                      Mangga
                    </span>
                  </div>
                  <div className="animate-float-gentle-alt flex flex-col items-center rounded-[20px] bg-surface/95 p-3 pt-4 shadow-ambient sm:translate-y-4">
                    <EsMamboPouch flavor="stroberi" className="h-28 w-auto sm:h-36" />
                    <span className="mt-2 rounded-full bg-stroberi-soft px-2.5 py-0.5 text-xs font-semibold text-[#9f1239]">
                      Stroberi
                    </span>
                  </div>
                  <div className="animate-float-gentle flex flex-col items-center rounded-[20px] bg-surface/95 p-3 pt-4 shadow-ambient">
                    <EsMamboPouch flavor="melon" className="h-28 w-auto sm:h-36" />
                    <span className="mt-2 rounded-full bg-melon-soft px-2.5 py-0.5 text-xs font-semibold text-melon-flavor">
                      Melon
                    </span>
                  </div>
                </div>

                <div className="relative mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-surface px-4 py-3 text-ink-primary sm:mt-8">
                  <p className="text-sm font-semibold">
                    Boleh campur 6 rasa! Min. {SITE_CONFIG.minResellerPcs} pcs langsung harga mitra.
                  </p>
                  <a
                    href="#kemitraan"
                    className="rounded-full bg-mangga-primary px-3.5 py-1.5 text-xs font-bold text-ink-primary transition-colors hover:bg-mangga-hover"
                  >
                    Gabung Reseller
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Cheerful Flavor Strip */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            {FLAVOR_STRIP.map((f) => (
              <a
                key={f.name}
                href="#katalog"
                onClick={() => setSearchQuery(f.name)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-transform hover:-translate-y-0.5",
                  f.bg,
                  f.text,
                )}
              >
                <span className={cn("h-2.5 w-2.5 rounded-full", f.dot)} />
                {f.name}
              </a>
            ))}
          </div>
        </section>

        {/* 2. Katalog Produk Interaktif */}
        <section id="katalog" className="border-t border-border-default bg-surface-tinted py-16 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.02em]">
                  Pilih Rasa Favoritmu
                </h2>
                <p className="mt-2 max-w-[58ch] text-ink-secondary">
                  Semua varian dibuat segar dalam kemasan higienis. Klik Pesan untuk langsung
                  terhubung ke WhatsApp kami.
                </p>
              </div>
              <label className="inline-flex h-11 cursor-pointer items-center gap-2.5 self-start rounded-full border border-border-default bg-surface px-4 text-sm font-medium text-ink-primary">
                <input
                  type="checkbox"
                  checked={showResellerPrice}
                  onChange={(e) => setShowResellerPrice(e.target.checked)}
                  className="h-4 w-4 accent-brand-pink"
                />
                Tampilkan harga reseller
              </label>
            </div>

            {/* Filter Kategori & Search */}
            <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div
                role="tablist"
                aria-label="Filter kategori produk"
                className="flex flex-wrap gap-2"
              >
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(cat)}
                      className={cn(
                        "h-10 rounded-full px-5 text-sm font-semibold transition-all",
                        active
                          ? "bg-brand-pink text-white shadow-pink-soft"
                          : "border border-border-default bg-surface text-ink-secondary hover:border-brand-pink/40 hover:text-brand-pink",
                      )}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full md:w-72">
                <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari rasa, mis. mangga..."
                  aria-label="Cari produk es mambo"
                  className="h-11 w-full rounded-full border border-border-default bg-surface pl-10 pr-4 text-sm text-ink-primary placeholder:text-ink-muted"
                />
              </div>
            </div>

            {/* Grid Produk Colorful */}
            {filteredVariants.length === 0 ? (
              <div className="mt-10 rounded-[24px] border border-border-default bg-surface p-10 text-center">
                <p className="font-semibold text-ink-primary">
                  Varian &ldquo;{searchQuery}&rdquo; belum ditemukan.
                </p>
                <p className="mt-1 text-sm text-ink-secondary">
                  Coba kata kunci lain atau lihat semua rasa yang tersedia.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("Semua");
                  }}
                  className="mt-4 h-11 rounded-full bg-brand-pink px-5 text-sm font-semibold text-white"
                >
                  Tampilkan Semua Rasa
                </button>
              </div>
            ) : (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredVariants.map((variant) => {
                  const flavor = FLAVOR_STYLES[variant.flavorKey];
                  const freeStock = getFreeStock(variant);
                  const available = freeStock > 0;
                  return (
                    <article key={variant.id} className="product-card animate-card-reveal">
                      <div className="product-card-surface flex h-full flex-col rounded-[24px] border border-border-default bg-surface p-4 transition-all duration-200">
                        <div className={cn("relative flex h-52 items-center justify-center overflow-hidden rounded-[18px]", flavor.bg)}>
                          <div className="product-card-media transition-transform duration-300 ease-out">
                            <EsMamboPouch flavor={variant.flavorKey} className="h-40 w-auto" />
                          </div>
                          {variant.label && (
                            <span
                              className={cn(
                                "absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold",
                                variant.label === "Best Seller" && "bg-mangga-primary text-ink-primary",
                                variant.label === "Promo" && "bg-brand-pink text-white",
                                variant.label === "New" && "bg-pandan-action text-white",
                              )}
                            >
                              {variant.label}
                            </span>
                          )}
                        </div>

                        <div className="mt-4 flex flex-1 flex-col px-1">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-xl font-bold text-ink-primary">
                              {variant.name}
                            </h3>
                            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-surface-tinted px-2.5 py-1 text-xs font-semibold text-ink-secondary">
                              <span className={cn("h-2 w-2 rounded-full", flavor.dot)} />
                              {variant.category}
                            </span>
                          </div>

                          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-secondary">
                            {variant.description}
                          </p>

                          <div className="mt-4 flex items-end justify-between border-t border-border-default pt-3 tabular-nums">
                            <div>
                              <p className="font-display text-xl font-bold text-ink-primary">
                                {formatRupiah(variant.retailPrice)}
                              </p>
                              {showResellerPrice && (
                                <p className="text-xs font-semibold text-brand-pink">
                                  Reseller {formatRupiah(variant.resellerPrice)}
                                </p>
                              )}
                            </div>
                            <span
                              className={cn(
                                "rounded-full px-2.5 py-1 text-xs font-semibold",
                                available
                                  ? "bg-pandan-soft text-pandan-action"
                                  : "bg-status-warning-soft text-status-warning",
                              )}
                            >
                              {available ? "Siap kirim" : "Pre-Order"}
                            </span>
                          </div>

                          <div className="mt-4 grid grid-cols-2 gap-2.5">
                            <button
                              type="button"
                              onClick={() => setDetailVariant(variant)}
                              className="h-11 rounded-full border border-border-default bg-surface text-sm font-semibold text-ink-primary transition-colors hover:bg-surface-tinted"
                            >
                              Detail
                            </button>
                            <a
                              href={buildCustomerProductWaUrl(variant.name)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-pandan-action text-sm font-semibold text-white transition-colors hover:bg-pandan-action-hover active:scale-[0.97]"
                            >
                              <MessageCircleIcon className="h-4 w-4" />
                              Pesan
                            </a>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 3. Keunggulan Produk (Colorful Pastel Blocks) */}
        <section className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="text-center">
            <h2 className="font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.02em]">
              Kenapa Banyak yang Suka?
            </h2>
            <p className="mx-auto mt-2 max-w-[54ch] text-ink-secondary">
              Dibuat bersih, rasa pas di lidah, dan praktis disimpan baik untuk camilan rumah maupun
              jualan di freezer warung.
            </p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[22px] bg-stroberi-soft p-6">
              <p className="font-display text-lg font-bold text-[#9f1239]">Kemasan 100 ml rapi</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                Plastik tebal terikat rapat agar tidak bocor saat ditumpuk di freezer atau cooler box.
              </p>
            </div>
            <div className="rounded-[22px] bg-mangga-soft p-6">
              <p className="font-display text-lg font-bold text-[#78350f]">Lembut & menyegarkan</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                Takaran sari buah, susu, dan gula pas — tidak keras seperti es batu dan tidak bikin serik.
              </p>
            </div>
            <div className="rounded-[22px] bg-melon-soft p-6">
              <p className="font-display text-lg font-bold text-melon-flavor">Tahan 3 bulan beku</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                Aman disimpan pada suhu -18°C sehingga stok reseller tetap awet dan segar terjaga.
              </p>
            </div>
            <div className="rounded-[22px] bg-susu-soft p-6">
              <p className="font-display text-lg font-bold text-susu-flavor">Struk digital rapi</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                Setiap pembelian mendapat struk thermal 58 mm dan tautan yang mudah dibagikan lewat WA.
              </p>
            </div>
          </div>
        </section>

        {/* 4. Harga Eceran vs Reseller */}
        <section id="harga" className="border-t border-border-default bg-surface-tinted py-16 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.02em]">
              Harga Transparan
            </h2>
            <p className="mt-2 max-w-[56ch] text-ink-secondary">
              Pilih belanja satuan untuk keluarga atau harga khusus mitra dengan minimal{" "}
              {SITE_CONFIG.minResellerPcs} pcs campur varian.
            </p>
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <div className="rounded-[24px] border border-border-default bg-surface p-7">
                <h3 className="font-display text-2xl font-bold text-ink-primary">Eceran Keluarga</h3>
                <p className="mt-1 text-sm text-ink-secondary">
                  Tanpa minimal beli, cocok untuk stok camilan di rumah.
                </p>
                <p className="mt-5 font-display text-4xl font-bold text-ink-primary tabular-nums">
                  Rp 2.000 <span className="font-sans text-sm font-normal text-ink-muted">/ pcs</span>
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-ink-secondary">
                  <li className="flex items-center gap-2"><CheckIcon className="h-4 w-4 text-brand-pink" /> Bebas pilih dan campur rasa</li>
                  <li className="flex items-center gap-2"><CheckIcon className="h-4 w-4 text-brand-pink" /> Varian Spesial (Alpukat): Rp 2.500 / pcs</li>
                  <li className="flex items-center gap-2"><CheckIcon className="h-4 w-4 text-brand-pink" /> Pesan cepat langsung lewat WhatsApp</li>
                </ul>
              </div>
              <div className="rounded-[24px] bg-brand-pink p-7 text-white shadow-pink-soft">
                <h3 className="font-display text-2xl font-bold">Mitra Reseller</h3>
                <p className="mt-1 text-sm text-white/90">
                  Lebih hemat untuk warung kelontong, kantin, dan frozen food.
                </p>
                <p className="mt-5 font-display text-4xl font-bold tabular-nums">
                  Rp 1.600 <span className="font-sans text-sm font-normal text-white/85">/ pcs</span>
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-white/95">
                  <li className="flex items-center gap-2"><CheckIcon className="h-4 w-4 text-mangga-primary" /> Minimal {SITE_CONFIG.minResellerPcs} pcs total campuran varian</li>
                  <li className="flex items-center gap-2"><CheckIcon className="h-4 w-4 text-mangga-primary" /> Bisa pre-order terjadwal lewat WhatsApp</li>
                  <li className="flex items-center gap-2"><CheckIcon className="h-4 w-4 text-mangga-primary" /> Notifikasi otomatis saat pesanan siap diambil</li>
                </ul>
                <a
                  href="#kemitraan"
                  className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-mangga-primary px-6 text-sm font-bold text-ink-primary transition-colors hover:bg-mangga-hover"
                >
                  Daftar Jadi Reseller
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Cara Pesan Lewat WhatsApp */}
        <section className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.02em]">
            3 Langkah Mudah Memesan
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div className="rounded-[22px] border border-border-default bg-surface p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-stroberi-soft font-display text-base font-bold text-brand-pink">
                1
              </span>
              <p className="mt-4 font-display text-lg font-bold text-ink-primary">Pilih varian rasa</p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                Cek katalog di atas dan tentukan jumlah pcs untuk setiap rasa favoritmu.
              </p>
            </div>
            <div className="rounded-[22px] border border-border-default bg-surface p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-mangga-soft font-display text-base font-bold text-[#78350f]">
                2
              </span>
              <p className="mt-4 font-display text-lg font-bold text-ink-primary">Kirim chat otomatis</p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                Klik tombol WhatsApp agar pesan langsung terisi otomatis tanpa repot mengetik ulang.
              </p>
            </div>
            <div className="rounded-[22px] border border-border-default bg-surface p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-pandan-soft font-display text-base font-bold text-pandan-action">
                3
              </span>
              <p className="mt-4 font-display text-lg font-bold text-ink-primary">Ambil atau terima</p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                Pesanan disiapkan beku dan rapi, lalu kami kabari lengkap beserta struk digitalnya.
              </p>
            </div>
          </div>
        </section>

        {/* 6. Kemitraan Reseller & Formulir Pendaftaran */}
        <section id="kemitraan" className="border-t border-border-default bg-mangga-soft/55 py-16 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <h2 className="font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.02em]">
                  Yuk Gabung Jadi Reseller
                </h2>
                <p className="mt-3 text-ink-secondary">
                  Punya warung, kantin, atau freezer di rumah? Daftar sekali agar nomor WhatsApp
                  Anda aktif sebagai mitra dan langsung menikmati harga reseller.
                </p>
                <ul className="mt-6 space-y-3 text-sm text-ink-primary">
                  <li className="flex items-start gap-2.5">
                    <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-pink" />
                    <span>Minimal pembelian {SITE_CONFIG.minResellerPcs} pcs (boleh campur varian).</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-pink" />
                    <span>Pemesanan cukup lewat WhatsApp tanpa perlu membuat akun login.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-pink" />
                    <span>Owner menginput jadwal ambil & mengabari saat pesanan siap.</span>
                  </li>
                </ul>
                <div className="mt-7">
                  <a
                    href={buildResellerOrderWaUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-pandan-action px-6 text-sm font-semibold text-white transition-all hover:bg-pandan-action-hover active:scale-[0.97]"
                  >
                    <MessageCircleIcon className="h-4 w-4" />
                    Pesan sebagai Reseller
                  </a>
                  <p className="mt-2 text-xs text-ink-muted">
                    Membuka WhatsApp dengan template format PESANAN RESELLER.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-[24px] border border-border-default bg-surface p-6 sm:p-8">
                  <h3 className="font-display text-2xl font-bold text-ink-primary">
                    Formulir Pendaftaran Mitra
                  </h3>
                  <p className="mt-1 text-sm text-ink-secondary">
                    Status awal pendaftaran adalah Pending hingga dikonfirmasi oleh Owner.
                  </p>

                  {formSubmitted ? (
                    <div
                      role="status"
                      className="mt-6 rounded-[16px] bg-pandan-soft p-5 text-ink-primary"
                    >
                      <p className="font-semibold text-pandan-action">
                        Pendaftaran diterima (Status: Pending)
                      </p>
                      <p className="mt-1 text-sm text-ink-secondary">
                        Terima kasih, {resellerForm.name}. Data Anda untuk wilayah{" "}
                        {resellerForm.area} sedang menunggu konfirmasi Owner lewat WhatsApp.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setFormSubmitted(false);
                          setResellerForm({
                            name: "",
                            whatsapp: "",
                            address: "",
                            area: "",
                            businessType: "",
                            estimatedPcs: "50",
                            notes: "",
                          });
                        }}
                        className="mt-4 h-10 rounded-full border border-border-default bg-surface px-4 text-sm font-semibold"
                      >
                        Kirim pendaftaran lain
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleResellerSubmit} className="mt-6 grid gap-4 sm:grid-cols-2" noValidate>
                      <div>
                        <label htmlFor="rsl-name" className="mb-1.5 block text-sm font-medium text-ink-primary">
                          Nama lengkap *
                        </label>
                        <input
                          id="rsl-name"
                          required
                          value={resellerForm.name}
                          onChange={(e) => setResellerForm({ ...resellerForm, name: e.target.value })}
                          placeholder="Contoh: Sari Wulandari"
                          className="h-11 w-full rounded-[12px] border border-border-default bg-surface px-3.5 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="rsl-wa" className="mb-1.5 block text-sm font-medium text-ink-primary">
                          Nomor WhatsApp *
                        </label>
                        <input
                          id="rsl-wa"
                          required
                          type="tel"
                          value={resellerForm.whatsapp}
                          onChange={(e) => setResellerForm({ ...resellerForm, whatsapp: e.target.value })}
                          placeholder="0812xxxxxxxx"
                          className="h-11 w-full rounded-[12px] border border-border-default bg-surface px-3.5 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label htmlFor="rsl-area" className="mb-1.5 block text-sm font-medium text-ink-primary">
                          Wilayah pemasaran *
                        </label>
                        <input
                          id="rsl-area"
                          required
                          value={resellerForm.area}
                          onChange={(e) => setResellerForm({ ...resellerForm, area: e.target.value })}
                          placeholder="Kecamatan / Kelurahan"
                          className="h-11 w-full rounded-[12px] border border-border-default bg-surface px-3.5 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="rsl-type" className="mb-1.5 block text-sm font-medium text-ink-primary">
                          Jenis usaha (opsional)
                        </label>
                        <input
                          id="rsl-type"
                          value={resellerForm.businessType}
                          onChange={(e) => setResellerForm({ ...resellerForm, businessType: e.target.value })}
                          placeholder="Warung, kantin, frozen food"
                          className="h-11 w-full rounded-[12px] border border-border-default bg-surface px-3.5 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="rsl-address" className="mb-1.5 block text-sm font-medium text-ink-primary">
                          Alamat lengkap
                        </label>
                        <input
                          id="rsl-address"
                          value={resellerForm.address}
                          onChange={(e) => setResellerForm({ ...resellerForm, address: e.target.value })}
                          placeholder="Nama jalan, nomor, RT/RW"
                          className="h-11 w-full rounded-[12px] border border-border-default bg-surface px-3.5 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="rsl-qty" className="mb-1.5 block text-sm font-medium text-ink-primary">
                          Perkiraan beli (pcs)
                        </label>
                        <input
                          id="rsl-qty"
                          type="number"
                          min={50}
                          value={resellerForm.estimatedPcs}
                          onChange={(e) => setResellerForm({ ...resellerForm, estimatedPcs: e.target.value })}
                          className="h-11 w-full rounded-[12px] border border-border-default bg-surface px-3.5 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label htmlFor="rsl-notes" className="mb-1.5 block text-sm font-medium text-ink-primary">
                          Catatan tambahan
                        </label>
                        <input
                          id="rsl-notes"
                          value={resellerForm.notes}
                          onChange={(e) => setResellerForm({ ...resellerForm, notes: e.target.value })}
                          placeholder="Jadwal ambil atau pertanyaan"
                          className="h-11 w-full rounded-[12px] border border-border-default bg-surface px-3.5 text-sm"
                        />
                      </div>

                      {formError && (
                        <p role="alert" className="text-sm font-medium text-status-danger sm:col-span-2">
                          {formError}
                        </p>
                      )}

                      <div className="sm:col-span-2">
                        <button
                          type="submit"
                          className="h-12 w-full rounded-full bg-brand-pink px-7 text-sm font-semibold text-white shadow-pink-soft transition-all hover:bg-brand-pink-hover active:scale-[0.98] sm:w-auto"
                        >
                          Daftar Jadi Reseller
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. Testimoni */}
        <section className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.02em]">
            Cerita dari Mitra & Pelanggan
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {INITIAL_TESTIMONIALS.map((t) => (
              <blockquote
                key={t.id}
                className="flex flex-col justify-between rounded-[22px] border border-border-default bg-surface p-6"
              >
                <p className="text-[15px] leading-relaxed text-ink-secondary">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <footer className="mt-5 border-t border-border-default pt-4">
                  <p className="font-semibold text-ink-primary">{t.name}</p>
                  <p className="text-xs text-ink-muted">
                    {t.role} · {t.area}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>

        {/* 8. FAQ Accordion & Kontak/Lokasi */}
        <section id="faq" className="border-t border-border-default bg-surface-tinted py-16 lg:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="grid gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <h2 className="font-display text-[clamp(1.85rem,3.2vw,2.6rem)] font-bold tracking-[-0.02em]">
                  Pertanyaan Umum
                </h2>
                <div className="mt-6 space-y-3">
                  {INITIAL_FAQS.map((faq) => {
                    const open = openFaqId === faq.id;
                    return (
                      <div
                        key={faq.id}
                        className="rounded-[18px] border border-border-default bg-surface"
                      >
                        <button
                          type="button"
                          aria-expanded={open}
                          onClick={() => setOpenFaqId(open ? "" : faq.id)}
                          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-ink-primary"
                        >
                          <span>{faq.question}</span>
                          <ChevronDownIcon
                            className={cn(
                              "h-5 w-5 shrink-0 text-brand-pink transition-transform duration-200",
                              open && "rotate-180",
                            )}
                          />
                        </button>
                        <div className="accordion-content" data-open={open}>
                          <div className="accordion-inner">
                            <p className="px-5 pb-4 text-sm leading-relaxed text-ink-secondary">
                              {faq.answer}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div id="kontak" className="lg:col-span-5">
                <div className="rounded-[24px] border border-border-default bg-surface p-6">
                  <h2 className="font-display text-2xl font-bold tracking-[-0.02em]">
                    Kontak & Lokasi
                  </h2>
                  <div className="mt-5 space-y-4 text-sm text-ink-secondary">
                    <div className="flex items-start gap-3">
                      <MapPinIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand-pink" />
                      <div>
                        <p className="font-semibold text-ink-primary">{SITE_CONFIG.brandName}</p>
                        <p>{SITE_CONFIG.address}</p>
                        <a
                          href={SITE_CONFIG.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-block font-semibold text-brand-pink underline"
                        >
                          Buka di Google Maps
                        </a>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <ClockIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand-pink" />
                      <div>
                        <p className="font-semibold text-ink-primary">Jam operasional</p>
                        <p>{SITE_CONFIG.hours}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <MessageCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-pandan-action" />
                      <div className="w-full">
                        <p className="font-semibold text-ink-primary">WhatsApp Business</p>
                        <div className="mt-1 flex items-center justify-between gap-2 rounded-[12px] bg-surface-tinted px-3 py-2">
                          <span className="font-mono text-sm font-medium text-ink-primary tabular-nums">
                            {SITE_CONFIG.whatsappDisplay}
                          </span>
                          <button
                            type="button"
                            onClick={handleCopyWa}
                            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border-default bg-surface px-3 text-xs font-semibold text-ink-primary hover:bg-surface-sunken"
                          >
                            {copiedWa ? <CheckIcon className="h-3.5 w-3.5 text-pandan-action" /> : <CopyIcon className="h-3.5 w-3.5" />}
                            {copiedWa ? "Disalin" : "Salin"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="mt-5 rounded-[12px] bg-brand-pink-soft px-4 py-3 text-xs leading-relaxed text-ink-primary">
                    {SITE_CONFIG.deliveryInfo}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border-default bg-surface py-8">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-4 text-sm text-ink-muted sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>
            © 2026 {SITE_CONFIG.brandName}. {SITE_CONFIG.instagramHandle}
          </p>
          <div className="flex flex-wrap gap-5">
            <a href="#katalog" className="hover:text-brand-pink">Katalog</a>
            <a href="#kemitraan" className="hover:text-brand-pink">Kemitraan</a>
            <Link href="/login" className="hover:text-brand-pink">Portal Owner / Staf</Link>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Button (Mobile-friendly) */}
      <a
        href={buildGeneralWaUrl()}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Pesan via WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-pandan-action text-white shadow-overlay transition-transform hover:scale-105 md:hidden"
      >
        <MessageCircleIcon className="h-6 w-6" />
      </a>

      {/* Detail Produk Modal */}
      {detailVariant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-product-title"
          onClick={() => setDetailVariant(null)}
        >
          <div
            className="animate-modal-in w-full max-w-md rounded-[24px] bg-surface p-6 shadow-overlay"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="detail-product-title" className="font-display text-2xl font-bold">
                  Es Mambo {detailVariant.name}
                </h3>
                <p className="text-sm text-ink-muted">{detailVariant.category}</p>
              </div>
              <button
                type="button"
                aria-label="Tutup detail produk"
                onClick={() => setDetailVariant(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border-default hover:bg-surface-tinted"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>

            <div className={cn("mt-4 flex h-44 items-center justify-center rounded-[18px]", FLAVOR_STYLES[detailVariant.flavorKey].bg)}>
              <EsMamboPouch flavor={detailVariant.flavorKey} className="h-36 w-auto" />
            </div>

            <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
              {detailVariant.description}
            </p>

            <dl className="mt-4 space-y-2 rounded-[14px] bg-surface-tinted p-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Harga eceran</dt>
                <dd className="font-semibold tabular-nums">{formatRupiah(detailVariant.retailPrice)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Harga reseller</dt>
                <dd className="font-semibold text-brand-pink tabular-nums">
                  {formatRupiah(detailVariant.resellerPrice)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Ukuran kemasan</dt>
                <dd className="font-medium">{detailVariant.packagingSize}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Penyimpanan</dt>
                <dd className="font-medium">{detailVariant.storageInfo}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Masa simpan</dt>
                <dd className="font-medium">{detailVariant.shelfLife}</dd>
              </div>
            </dl>

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setDetailVariant(null)}
                className="h-11 flex-1 rounded-full border border-border-default bg-surface text-sm font-semibold hover:bg-surface-tinted"
              >
                Tutup
              </button>
              <a
                href={buildCustomerProductWaUrl(detailVariant.name)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-pandan-action text-sm font-semibold text-white hover:bg-pandan-action-hover"
              >
                <MessageCircleIcon className="h-4 w-4" />
                Pesan WA
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
