-- =====================================================================
-- ONGKIR OTOMATIS DI DATABASE (aman dijalankan berulang)
-- Jalankan di Supabase → SQL Editor SETELAH orders.sql.
--
-- Ongkir dari tabel tarif per provinsi dihitung DI DATABASE lalu langsung ditambahkan ke total
-- pesanan, tanpa butuh SUPABASE_SECRET_KEY. Berat = jumlah pcs × 30 gram, dibulatkan ke atas per kg
-- (minimal 1 kg). Angka & rumus HARUS sama dengan lib/shipping.ts (PROVINCE_RATES, tableQuote):
--   reguler = perKg × kg | ekonomi = perKg × 0,8 × kg | kargo (≥ 10 kg) = perKg × 0,5 × kg,
--   masing-masing dibulatkan ke atas kelipatan Rp 500.
-- Ubah tarif? Ubah di lib/shipping.ts DAN tabel di bawah, lalu jalankan ulang file ini.
-- =====================================================================

create table if not exists public.shipping_rates (
  province text primary key,
  per_kg integer not null check (per_kg > 0),
  etd_min integer not null,
  etd_max integer not null
);
alter table public.shipping_rates enable row level security;
revoke all on public.shipping_rates from anon, authenticated;
grant select on public.shipping_rates to anon, authenticated;
drop policy if exists "shipping rates public read" on public.shipping_rates;
create policy "shipping rates public read" on public.shipping_rates for select to anon, authenticated using (true);

insert into public.shipping_rates (province, per_kg, etd_min, etd_max) values
  ('DKI Jakarta', 10000, 1, 2),
  ('Banten', 11000, 1, 2),
  ('Jawa Barat', 13000, 1, 3),
  ('Jawa Tengah', 18000, 2, 3),
  ('DI Yogyakarta', 18000, 2, 3),
  ('Jawa Timur', 21000, 2, 4),
  ('Bali', 27000, 2, 4),
  ('Lampung', 19000, 2, 3),
  ('Sumatera Selatan', 24000, 2, 4),
  ('Bengkulu', 28000, 3, 5),
  ('Jambi', 26000, 3, 4),
  ('Kepulauan Bangka Belitung', 28000, 3, 4),
  ('Riau', 28000, 3, 4),
  ('Kepulauan Riau', 32000, 3, 5),
  ('Sumatera Barat', 29000, 3, 4),
  ('Sumatera Utara', 31000, 3, 5),
  ('Aceh', 38000, 4, 6),
  ('Kalimantan Barat', 33000, 3, 5),
  ('Kalimantan Tengah', 38000, 4, 6),
  ('Kalimantan Selatan', 33000, 3, 5),
  ('Kalimantan Timur', 38000, 3, 5),
  ('Kalimantan Utara', 50000, 4, 7),
  ('Nusa Tenggara Barat', 34000, 3, 5),
  ('Nusa Tenggara Timur', 48000, 4, 7),
  ('Sulawesi Selatan', 38000, 3, 5),
  ('Sulawesi Barat', 46000, 4, 6),
  ('Sulawesi Tenggara', 47000, 4, 6),
  ('Sulawesi Tengah', 48000, 4, 7),
  ('Gorontalo', 52000, 4, 7),
  ('Sulawesi Utara', 50000, 4, 6),
  ('Maluku', 62000, 5, 8),
  ('Maluku Utara', 64000, 5, 8),
  ('Papua Barat', 80000, 5, 9),
  ('Papua Barat Daya', 80000, 5, 9),
  ('Papua', 85000, 5, 9),
  ('Papua Tengah', 95000, 6, 10),
  ('Papua Selatan', 95000, 6, 10),
  ('Papua Pegunungan', 120000, 7, 12)
on conflict (province) do update set per_kg = excluded.per_kg, etd_min = excluded.etd_min, etd_max = excluded.etd_max;

-- Pasang ongkir tabel ke pesanan milik customer yang sedang login.
-- Hanya untuk pesanan sendiri, masih menunggu bayar, belum dibayar, dan ongkirnya belum diisi.
create or replace function public.apply_table_shipping(p_order_number text, p_province text, p_option text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  o public.orders%rowtype; r public.shipping_rates%rowtype;
  v_pcs integer; v_kg integer; v_cost integer; v_courier text;
begin
  if auth.uid() is null then raise exception 'Silakan masuk ke akun terlebih dahulu.' using errcode = 'P0001'; end if;
  select * into o from public.orders where order_number = p_order_number and user_id = auth.uid() for update;
  if not found then raise exception 'Pesanan tidak ditemukan.' using errcode = 'P0001'; end if;
  if o.status <> 'pending_payment' or o.payment_status <> 'unpaid' or o.shipping_cost > 0 then
    return jsonb_build_object('applied', false, 'shipping_cost', o.shipping_cost, 'total', o.total);
  end if;
  select * into r from public.shipping_rates where province = p_province;
  if not found then raise exception 'Provinsi tujuan tidak dikenal.' using errcode = 'P0001'; end if;

  select coalesce(sum(qty), 0) into v_pcs from public.order_items where order_id = o.id;
  v_kg := greatest(1, ceil(v_pcs * 30 / 1000.0)::integer);
  if p_option = 'tabel:reguler' then
    v_cost := ceil(r.per_kg * v_kg / 500.0)::integer * 500; v_courier := 'Reguler REG';
  elsif p_option = 'tabel:ekonomi' then
    v_cost := ceil(r.per_kg * 0.8 * v_kg / 500.0)::integer * 500; v_courier := 'Ekonomi ECO';
  elsif p_option = 'tabel:kargo' and v_kg >= 10 then
    v_cost := ceil(r.per_kg * 0.5 * v_kg / 500.0)::integer * 500; v_courier := 'Kargo CARGO';
  else
    raise exception 'Layanan pengiriman tidak valid.' using errcode = 'P0001';
  end if;

  update public.orders set shipping_cost = v_cost, courier = v_courier where id = o.id
  returning * into o;   -- trigger orders_before_update menghitung total = subtotal + ongkir
  return jsonb_build_object('applied', true, 'shipping_cost', o.shipping_cost, 'total', o.total, 'kg', v_kg);
end $$;

revoke all on function public.apply_table_shipping(text, text, text) from public, anon;
grant execute on function public.apply_table_shipping(text, text, text) to authenticated;

notify pgrst, 'reload schema';
