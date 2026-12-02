-- Riwayat Mass Update produk (Admin → Produk & Stok → Mass update).
-- Menyimpan siapa yang download template / upload perubahan, kapan, dan ringkasan hasilnya.
-- Aman dijalankan berulang. Jalankan sekali di Supabase → SQL Editor (butuh fungsi public.is_admin() dari security.sql).

create table if not exists public.product_mass_updates (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  admin_email text not null default '',
  kind text not null check (kind in ('download', 'upload')),
  file_name text not null default '',
  filters jsonb not null default '{}'::jsonb,
  total_rows integer not null default 0,
  changed_count integer not null default 0,
  created_count integer not null default 0,
  error_count integer not null default 0,
  details jsonb not null default '{}'::jsonb
);

create index if not exists product_mass_updates_created_idx on public.product_mass_updates (created_at desc);

alter table public.product_mass_updates enable row level security;
revoke all on public.product_mass_updates from anon;

drop policy if exists "admin manage mass updates" on public.product_mass_updates;
create policy "admin manage mass updates" on public.product_mass_updates
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

notify pgrst, 'reload schema';
