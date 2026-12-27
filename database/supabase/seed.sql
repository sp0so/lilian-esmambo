-- Seed awal pengembangan Lilian Es Mambo (dev only)
insert into public.categories (name, slug, sort_order) values
  ('Buah', 'buah', 1),
  ('Susu', 'susu', 2),
  ('Cokelat', 'cokelat', 3),
  ('Spesial', 'spesial', 4)
on conflict (slug) do nothing;

insert into public.permissions (code, description) values
  ('catalog:manage', 'Kelola produk, kategori, dan varian'),
  ('inventory:manage', 'Penyesuaian stok & pencatatan barang rusak'),
  ('reseller:manage', 'Setujui/tolak dan kelola reseller'),
  ('finance:view', 'Lihat laporan laba dan HPP'),
  ('sale:cancel', 'Batalkan transaksi penjualan')
on conflict (code) do nothing;
