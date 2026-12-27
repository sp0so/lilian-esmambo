"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SITE_CONFIG } from "@backend";
import { ArrowLeftIcon, LockIcon, SnowflakeIcon } from "@/components/ui/icons";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("owner@lilian-esmambo.id");
  const [password, setPassword] = useState("••••••••");
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password.trim()) {
      setError("Email dan password wajib diisi.");
      return;
    }
    if (email.toLowerCase().includes("staf")) {
      router.push("/staf");
    } else {
      router.push("/owner");
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md rounded-[20px] border border-border-default bg-surface p-6 sm:p-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink-primary"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Kembali ke Landing Page
        </Link>

        <div className="mt-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-pink text-white shadow-pink-soft">
            <SnowflakeIcon className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold leading-tight">
              Portal {SITE_CONFIG.brandName}
            </h1>
            <p className="text-sm text-ink-muted">Login khusus Owner dan Staf</p>
          </div>
        </div>

        <div className="mt-5 rounded-[12px] bg-brand-pink-soft px-3.5 py-2.5 text-xs leading-relaxed text-ink-primary">
          <strong>Mode Preview UI:</strong> Autentikasi Supabase siap disambungkan melalui{" "}
          <code className="font-mono">backend/supabase/admin.ts</code>. Gunakan tombol peran di
          bawah untuk mencoba alur RBAC.
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 w-full rounded-[10px] border border-border-default bg-surface px-3.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="login-pass" className="mb-1.5 block text-sm font-medium">
              Password
            </label>
            <input
              id="login-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 w-full rounded-[10px] border border-border-default bg-surface px-3.5 text-sm"
            />
          </div>
          {error && (
            <p role="alert" className="text-sm font-medium text-status-danger">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="h-11 w-full rounded-[10px] bg-pandan-action text-sm font-semibold text-white transition-colors hover:bg-pandan-action-hover active:scale-[0.98]"
          >
            Masuk Dashboard
          </button>
        </form>

        <div className="mt-6 border-t border-border-default pt-5">
          <p className="text-xs font-semibold text-ink-muted">Akses cepat demo RBAC:</p>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => router.push("/owner")}
              className="h-11 rounded-[10px] border border-border-default bg-surface-tinted px-3 text-sm font-semibold text-ink-primary hover:bg-surface-sunken"
            >
              Masuk Owner
            </button>
            <button
              type="button"
              onClick={() => router.push("/staf")}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] border border-border-default bg-surface-tinted px-3 text-sm font-semibold text-ink-primary hover:bg-surface-sunken"
            >
              <LockIcon className="h-3.5 w-3.5 text-ink-muted" />
              Masuk Staf
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
