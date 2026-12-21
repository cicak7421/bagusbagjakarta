-- Urutan produk di beranda: pin dari admin + urutan otomatis harian dari jumlah dilihat.
--  * site_settings.home_pins : array id produk yang di-pin, urut sesuai pilihan admin (Admin → Pengaturan → Urutan Beranda)
--  * product_views           : jumlah halaman produk dibuka per hari (WIB). Tidak bisa dibaca langsung oleh publik.
--  * track_product_view(id)  : dipanggil browser saat halaman produk dibuka (sekali per sesi per produk)
--  * product_popularity()    : skor per produk = jumlah dilihat 14 hari terakhir, makin baru makin berat (×0,85 per hari)
-- Aman dijalankan ulang.

alter table public.site_settings add column if not exists home_pins jsonb not null default '[]'::jsonb;

create table if not exists public.product_views (
  product_id uuid not null references public.products(id) on delete cascade,
  day date not null,
  views integer not null default 0,
  primary key (product_id, day)
);
alter table public.product_views enable row level security;
drop policy if exists "admin read product views" on public.product_views;
create policy "admin read product views" on public.product_views for select to authenticated using (public.is_admin());

create or replace function public.track_product_view(p_id uuid)
returns void language sql security definer set search_path = public as $$
  insert into public.product_views (product_id, day, views)
  select p_id, (now() at time zone 'Asia/Jakarta')::date, 1
  where exists (select 1 from public.products where id = p_id and is_active)
  on conflict (product_id, day) do update set views = least(public.product_views.views + 1, 100000);
$$;
revoke all on function public.track_product_view(uuid) from public;
grant execute on function public.track_product_view(uuid) to anon, authenticated;

create or replace function public.product_popularity()
returns table (product_id uuid, score double precision) language sql stable security definer set search_path = public as $$
  select v.product_id, sum(v.views * power(0.85, ((now() at time zone 'Asia/Jakarta')::date - v.day)))::double precision
  from public.product_views v
  where v.day > (now() at time zone 'Asia/Jakarta')::date - 14
  group by v.product_id;
$$;
revoke all on function public.product_popularity() from public;
grant execute on function public.product_popularity() to anon, authenticated;

-- Data lama lebih dari 60 hari tidak dipakai lagi
delete from public.product_views where day < (now() at time zone 'Asia/Jakarta')::date - 60;
