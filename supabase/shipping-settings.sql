-- Pengaturan pengiriman dari Admin → Website → Pengiriman (components/shipping-admin.tsx).
-- Isi: kurir yang dimatikan + opsi "Ambil di tempat" (ongkir Rp 0).
-- Aman dijalankan berulang. Jalankan sekali di Supabase → SQL Editor.
--
-- Bentuk data: {"disabled": ["tiki","pos"], "pickup": {"enabled": true, "address": "...", "note": "..."}}
-- Kolom ini ikut terbaca publik bersama site_settings (dipakai halaman keranjang/checkout) dan hanya admin yang bisa mengubahnya
-- (kebijakan RLS site_settings yang sudah ada).

alter table public.site_settings add column if not exists shipping_settings jsonb not null default '{}'::jsonb;

do $$ begin
  alter table public.site_settings add constraint site_settings_shipping_settings_obj
    check (jsonb_typeof(shipping_settings) = 'object');
exception when duplicate_object then null; end $$;

notify pgrst, 'reload schema';
