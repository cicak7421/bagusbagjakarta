-- =====================================================================
-- HALAMAN KLAIM VOUCHER LEWAT QR (aman dijalankan berulang). Jalankan SETELAH vouchers.sql.
--
--  * vouchers.claim_page  : kalau true, kode ini punya halaman publik /klaim/<KODE> (untuk QR di kartu/brosur).
--                           Voucher lain tetap rahasia: halaman klaim kode biasa tampil "tidak ditemukan".
--  * vouchers.claim_title : judul hadiah di halaman klaim (mis. "FREE Goodie Bag"). Kosong = nama produk bonus.
--  * vouchers.claim_wa_text : teks WhatsApp otomatis untuk QR "Chat admin". Kosong = teks bawaan.
--  * vouchers.scan_count  : berapa kali halaman klaim dibuka (scan QR / klik link).
--  * voucher_claim_open(p_code) : dipanggil halaman /klaim (boleh tanpa login). Menambah scan_count dan
--    mengembalikan info aman untuk ditampilkan + status (ok / belum mulai / kedaluwarsa / kuota habis).
-- =====================================================================

alter table public.vouchers add column if not exists claim_page boolean not null default false;
alter table public.vouchers add column if not exists claim_title text not null default '';
alter table public.vouchers add column if not exists claim_wa_text text not null default '';
alter table public.vouchers add column if not exists scan_count integer not null default 0;
do $$ begin
  alter table public.vouchers add constraint vouchers_claim_len check (char_length(claim_title) <= 80 and char_length(claim_wa_text) <= 300);
exception when duplicate_object then null; end $$;

create or replace function public.voucher_claim_open(p_code text)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare v public.vouchers; pr public.products%rowtype; n integer; st text := 'ok';
begin
  select * into v from public.vouchers where code = upper(btrim(coalesce(p_code, ''))) and claim_page = true;
  if not found then return null; end if;
  update public.vouchers set scan_count = scan_count + 1 where id = v.id;

  if not v.is_active then st := 'inactive';
  elsif v.starts_at is not null and now() < v.starts_at then st := 'not_started';
  elsif v.ends_at is not null and now() > v.ends_at then st := 'expired';
  elsif v.max_uses is not null then
    select count(*) into n from public.voucher_redemptions r join public.orders o on o.id = r.order_id
     where r.voucher_id = v.id and o.status <> 'cancelled';
    if n >= v.max_uses then st := 'quota'; end if;
  end if;
  if v.kind = 'free_item' then
    select * into pr from public.products where id = v.product_id and is_active = true;
    if not found and st = 'ok' then st := 'unavailable'; end if;
  end if;

  return jsonb_build_object(
    'code', v.code, 'kind', v.kind, 'percent', v.percent, 'min_subtotal', v.min_subtotal,
    'starts_at', v.starts_at, 'ends_at', v.ends_at, 'state', st,
    'title', v.claim_title, 'wa_text', v.claim_wa_text,
    'item', case when v.kind = 'free_item' and pr.id is not null then jsonb_build_object(
      'name', pr.name, 'slug', pr.slug, 'image_url', pr.image_url, 'qty', v.free_qty,
      'color', v.color_name, 'motif', v.motif_name, 'size', v.size_name) end);
end $$;

revoke all on function public.voucher_claim_open(text) from public;
grant execute on function public.voucher_claim_open(text) to anon, authenticated;

notify pgrst, 'reload schema';
