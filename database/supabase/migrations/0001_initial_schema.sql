-- Lilian Es Mambo — Migrasi Awal PostgreSQL / Supabase
-- Mencakup: RBAC (Pre-Order hard-guard Owner only), Produk/Varian, Persediaan & Reservasi Atomik,
-- Penjualan & Tautan Struk Token, Pre-Order, Reseller, Pengeluaran, CMS, dan Audit Log append-only.

create extension if not exists "pgcrypto";

-- 1. Profil & RBAC
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text,
  role text not null check (role in ('owner', 'staf')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.permissions (
  code text primary key,
  description text not null
);

create table if not exists public.user_permissions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  permission_code text not null references public.permissions(code) on delete cascade,
  granted_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  primary key (user_id, permission_code),
  -- Hard rule: izin input pre-order hanya milik Owner dan tidak dapat diberikan ke Staf.
  constraint no_preorder_manage_permission check (permission_code <> 'preorder:manage')
);

-- 2. Produk, Kategori & Varian
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order int not null default 0
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id),
  name text not null,
  slug text not null unique,
  description text not null default '',
  packaging_size text not null default '100 ml / pcs',
  storage_info text not null default 'Simpan di freezer suhu -18°C',
  shelf_life text not null default '3 bulan dalam freezer',
  is_active boolean not null default true,
  is_featured boolean not null default false,
  publish_status text not null default 'draft' check (publish_status in ('draft', 'published', 'archived')),
  label text check (label in ('Best Seller', 'New', 'Promo')),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique,
  name text not null,
  flavor_key text not null,
  hpp integer not null check (hpp >= 0),
  retail_price integer not null check (retail_price >= 0),
  reseller_price integer not null check (reseller_price >= 0),
  min_stock integer not null default 20 check (min_stock >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Persediaan & Mutasi
create table if not exists public.inventory (
  variant_id uuid primary key references public.product_variants(id) on delete cascade,
  physical_qty integer not null default 0 check (physical_qty >= 0),
  reserved_qty integer not null default 0 check (reserved_qty >= 0),
  updated_at timestamptz not null default now(),
  constraint reserved_lte_physical check (reserved_qty <= physical_qty)
);

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id),
  delta_qty integer not null,
  source text not null check (source in ('production', 'sale', 'stock_in', 'damaged', 'expired', 'manual_adjustment', 'order_cancel')),
  reference_id uuid,
  notes text,
  actor_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 4. Reseller
create table if not exists public.resellers (
  id uuid primary key default gen_random_uuid(),
  reseller_code text not null unique,
  name text not null,
  whatsapp text not null check (whatsapp ~ '^[0-9]+$'),
  area text not null,
  address text not null,
  business_type text,
  min_purchase_pcs integer not null default 50 check (min_purchase_pcs >= 1),
  status text not null default 'Pending' check (status in ('Pending', 'Active', 'Rejected', 'Suspended')),
  joined_at timestamptz,
  created_at timestamptz not null default now()
);

-- 5. Penjualan & Struk
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  sale_code text not null unique,
  reseller_id uuid references public.resellers(id),
  customer_name text not null default 'Pelanggan Umum',
  total_pcs integer not null check (total_pcs > 0),
  subtotal integer not null check (subtotal >= 0),
  discount integer not null default 0 check (discount >= 0),
  total_amount integer not null check (total_amount >= 0),
  down_payment integer not null default 0 check (down_payment >= 0),
  amount_paid integer not null default 0 check (amount_paid >= 0),
  change_amount integer not null default 0 check (change_amount >= 0),
  payment_method text not null check (payment_method in ('Tunai', 'Transfer Bank', 'QRIS', 'Lainnya')),
  source text not null check (source in ('Penjualan Langsung', 'Pre-Order WhatsApp', 'Lainnya')),
  status text not null check (status in ('Pending', 'Paid', 'Cancelled', 'Refunded')),
  cancel_reason text,
  cashier_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id),
  qty integer not null check (qty > 0),
  unit_price integer not null check (unit_price >= 0),
  unit_hpp integer not null check (unit_hpp >= 0)
);

create table if not exists public.receipt_links (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  token text not null unique default encode(gen_random_bytes(24), 'hex'),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.idempotency_keys (
  key text primary key,
  request_hash text not null,
  status text not null check (status in ('in_progress', 'succeeded', 'failed')),
  response_json jsonb,
  created_at timestamptz not null default now()
);

-- 6. Pre-Order Reseller (mutasi khusus Owner)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  reseller_id uuid not null references public.resellers(id),
  pickup_at timestamptz not null,
  total_pcs integer not null check (total_pcs > 0),
  total_amount integer not null check (total_amount >= 0),
  down_payment integer not null default 0 check (down_payment >= 0),
  payment_status text not null default 'Belum Bayar' check (payment_status in ('Belum Bayar', 'DP', 'Lunas')),
  status text not null default 'Diproses' check (status in ('Diproses', 'Siap Diambil', 'Selesai', 'Dibatalkan')),
  notes text,
  cancel_reason text,
  last_chat_clicked_by uuid references public.profiles(id),
  last_chat_clicked_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id),
  qty integer not null check (qty > 0),
  unit_price integer not null check (unit_price >= 0),
  packed boolean not null default false
);

-- 7. Pengeluaran Operasional
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  description text not null,
  amount integer not null check (amount > 0),
  expense_date date not null default current_date,
  is_hpp_included boolean not null default false,
  receipt_path text,
  actor_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 8. Audit Log (append-only)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  module text not null,
  action text not null,
  detail jsonb,
  created_at timestamptz not null default now()
);

-- Aktifkan RLS
alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.sales enable row level security;
alter table public.audit_logs enable row level security;

-- Helper role check
create or replace function public.is_owner()
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'owner' and is_active = true
  );
$$;

-- Hard Rule RLS: hanya Owner yang boleh INSERT/DELETE pre-order
create policy "owner_insert_orders" on public.orders
  for insert to authenticated
  with check (public.is_owner());

create policy "owner_delete_orders" on public.orders
  for delete to authenticated
  using (public.is_owner());

create policy "staff_read_orders" on public.orders
  for select to authenticated
  using (true);

-- Audit log hanya bisa dibaca Owner & hanya append
create policy "owner_read_audit" on public.audit_logs
  for select to authenticated
  using (public.is_owner());
