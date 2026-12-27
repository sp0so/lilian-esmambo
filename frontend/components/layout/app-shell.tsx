"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@database/types";
import { SITE_CONFIG } from "@backend";
import { cn } from "@/lib/utils";
import {
  ArrowLeftIcon,
  LockIcon,
  PackageIcon,
  ShoppingBagIcon,
  SnowflakeIcon,
  UsersIcon,
} from "@/components/ui/icons";

export function AppShell({
  role,
  title,
  subtitle,
  children,
}: {
  role: Role;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isOwner = role === "owner";

  const navItems = isOwner
    ? [
        { href: "/owner", label: "Overview & Pre-Order", icon: UsersIcon },
        { href: "/pos", label: "Kasir POS", icon: ShoppingBagIcon },
        { href: "/staf", label: "Produksi & Siap", icon: PackageIcon },
      ]
    : [
        { href: "/staf", label: "Produksi & Siap", icon: PackageIcon },
        { href: "/pos", label: "Kasir POS", icon: ShoppingBagIcon },
      ];

  return (
    <div className="min-h-screen bg-canvas lg:flex">
      {/* Sidebar Desktop */}
      <aside className="no-print hidden w-[248px] shrink-0 flex-col border-r border-border-default bg-surface-tinted lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-border-default px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-pink text-white">
            <SnowflakeIcon className="h-4 w-4" />
          </span>
          <span className="font-display text-base font-bold">{SITE_CONFIG.brandName}</span>
        </div>

        <div className="p-4">
          <div className="rounded-[12px] border border-border-default bg-surface px-3 py-2.5">
            <p className="text-xs text-ink-muted">Peran aktif (Demo)</p>
            <p className="text-sm font-semibold capitalize text-ink-primary">{role}</p>
          </div>

          <nav aria-label="Navigasi dashboard" className="mt-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex h-11 items-center gap-2.5 rounded-full px-3.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-brand-pink text-white shadow-pink-soft"
                      : "text-ink-secondary hover:bg-surface-sunken hover:text-ink-primary",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
            {!isOwner && (
              <div className="mt-2 flex items-center gap-2 rounded-[10px] bg-surface-sunken/70 px-3 py-2.5 text-xs text-ink-muted">
                <LockIcon className="h-3.5 w-3.5 shrink-0" />
                <span>Input Pre-Order khusus Owner</span>
              </div>
            )}
          </nav>
        </div>

        <div className="mt-auto border-t border-border-default p-4 space-y-2">
          <Link
            href="/login"
            className="flex h-10 items-center justify-center rounded-[10px] border border-border-default bg-surface text-xs font-semibold text-ink-primary hover:bg-surface-sunken"
          >
            Ganti Peran Login
          </Link>
          <Link
            href="/"
            className="flex h-10 items-center justify-center gap-1.5 rounded-[10px] text-xs font-medium text-ink-secondary hover:bg-surface-sunken hover:text-ink-primary"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Ke Landing Page
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-border-default bg-surface/95 px-4 py-3 backdrop-blur-sm sm:px-6">
          <div>
            <h1 className="text-lg font-semibold text-ink-primary sm:text-xl">{title}</h1>
            {subtitle && <p className="text-xs text-ink-muted sm:text-sm">{subtitle}</p>}
          </div>

          {/* Mobile Quick Switcher */}
          <div className="flex flex-wrap items-center gap-2 lg:hidden">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-[8px] px-3 py-1.5 text-xs font-semibold",
                  pathname === item.href
                    ? "bg-pandan-action text-white"
                    : "border border-border-default bg-surface text-ink-secondary",
                )}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/"
              className="rounded-[8px] px-2.5 py-1.5 text-xs font-medium text-ink-muted"
            >
              Beranda
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
