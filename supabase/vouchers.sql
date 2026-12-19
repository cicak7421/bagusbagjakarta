-- =====================================================================
-- KODE VOUCHER (aman dijalankan berulang). Jalankan di Supabase → SQL Editor SETELAH orders.sql.
--
--  * vouchers            : dibuat admin di panel (Admin → Voucher). Dua jenis:
--      - percent   : diskon X% dari harga barang (setelah diskon grosir). Ongkir tidak ikut didiskon.
--      - free_item : bonus barang tertentu (produk + varian + jumlah) dengan harga Rp 0. Stok ikut berkurang.
--  * voucher_redemptions : satu baris per pesanan yang memakai voucher (kuota dihitung dari pesanan yang tidak batal).
--  * create_order_voucher(p_items, p_shipping, p_voucher): create_order() + pasang voucher dalam SATU transaksi.
--    Kalau voucher ditolak, pesanan tidak jadi dibuat (stok kembali otomatis karena transaksi dibatalkan).
--
-- Diskon persen DILEBUR ke harga per pcs (unit_price) tiap baris, jadi jumlah unit_price × qty selalu sama
-- dengan subtotal. Ini penting untuk Fintar: baris pesanan yang dikirim harus pas dengan total tagihan.
-- =====================================================================

create table if not exists public.vouchers (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  kind text not null check (kind in ('percent', 'free_item')),
  percent numeric(5,2) not null default 0,
  product_id uuid references public.products(id) on delete set null,
  color_name text,
  motif_name text,
  size_name text,
  free_qty integer not null default 1,
  min_subtotal numeric(14,2) not null default 0 check (min_subtotal >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  max_uses integer check (max_uses is null or max_uses > 0),
  max_per_user integer check (max_per_user is null or max_per_user > 0) default 1,
  is_active boolean not null default true,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vouchers_code_fmt check (code ~ '^[A-Z0-9_-]{3,32}$'),
  constraint vouchers_kind_fields check (
    (kind = 'percent' and percent > 0 and percent <= 90)
    or (kind = 'free_item' and free_qty between 1 and 10000)),
  constraint vouchers_note_len check (char_length(note) <= 200)
);
create unique index if not exists vouchers_code_key on public.vouchers (code);

create table if not exists public.voucher_redemptions (
  id uuid primary key default gen_random_uuid(),
  voucher_id uuid references public.vouchers(id) on delete set null,
  order_id uuid not null unique references public.orders(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  code text not null,
  discount_amount numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists voucher_redemptions_voucher_idx on public.voucher_redemptions (voucher_id);
create index if not exists voucher_redemptions_user_idx on public.voucher_redemptions (user_id, voucher_id);

alter table public.orders add column if not exists voucher_code text;
alter table public.orders add column if not exists voucher_discount numeric(14,2) not null default 0;
alter table public.order_items add column if not exists base_unit_price numeric(14,2);
alter table public.order_items add column if not exists discount_percent numeric(5,2) not null default 0;
alter table public.order_items add column if not exists voucher_percent numeric(5,2) not null default 0;
alter table public.order_items add column if not exists is_free_gift boolean not null default false;

-- Hanya admin yang boleh membaca/menulis voucher langsung. Customer lewat fungsi di bawah.
alter table public.vouchers enable row level security;
alter table public.voucher_redemptions enable row level security;
revoke all on public.vouchers, public.voucher_redemptions from anon, authenticated;
grant select, insert, update, delete on public.vouchers to authenticated;
grant select on public.voucher_redemptions to authenticated;

drop policy if exists "vouchers admin all" on public.vouchers;
create policy "vouchers admin all" on public.vouchers for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "voucher redemptions admin read" on public.voucher_redemptions;
create policy "voucher redemptions admin read" on public.voucher_redemptions for select to authenticated
  using (public.is_admin());

create or replace function public.vouchers_before_write()
returns trigger language plpgsql set search_path = public as $$
begin
  new.code := upper(btrim(new.code));
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists vouchers_before_write on public.vouchers;
create trigger vouchers_before_write before insert or update on public.vouchers
  for each row execute function public.vouchers_before_write();

-- ---------- Cek voucher (dipakai halaman checkout untuk pratinjau) ----------
-- Mengembalikan info voucher yang aman ditampilkan ke pembeli, atau raise P0001 dengan alasan yang jelas.
-- Minimal belanja TIDAK dicek di sini (dicek saat pesanan dibuat), hanya dikembalikan supaya bisa ditampilkan.
create or replace function public._voucher_check(p_code text, p_uid uuid, p_lock boolean)
returns public.vouchers language plpgsql security definer set search_path = public as $$
declare v public.vouchers; n integer;
begin
  if p_lock then
    select * into v from public.vouchers where code = upper(btrim(coalesce(p_code, ''))) for update;
  else
    select * into v from public.vouchers where code = upper(btrim(coalesce(p_code, '')));
  end if;
  if not found or not v.is_active then raise exception 'Kode voucher tidak ditemukan atau sudah tidak berlaku.' using errcode = 'P0001'; end if;
  if v.starts_at is not null and now() < v.starts_at then raise exception 'Voucher ini belum bisa dipakai. Berlaku mulai %.', to_char(v.starts_at at time zone 'Asia/Jakarta', 'DD-MM-YYYY HH24:MI') || ' WIB' using errcode = 'P0001'; end if;
  if v.ends_at is not null and now() > v.ends_at then raise exception 'Voucher ini sudah kedaluwarsa.' using errcode = 'P0001'; end if;
  if v.max_uses is not null then
    select count(*) into n from public.voucher_redemptions r join public.orders o on o.id = r.order_id
     where r.voucher_id = v.id and o.status <> 'cancelled';
    if n >= v.max_uses then raise exception 'Kuota voucher ini sudah habis.' using errcode = 'P0001'; end if;
  end if;
  if v.max_per_user is not null then
    select count(*) into n from public.voucher_redemptions r join public.orders o on o.id = r.order_id
     where r.voucher_id = v.id and r.user_id = p_uid and o.status <> 'cancelled';
    if n >= v.max_per_user then raise exception 'Kamu sudah memakai voucher ini.' using errcode = 'P0001'; end if;
  end if;
  return v;
end $$;

create or replace function public.voucher_info(p_code text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); v public.vouchers; pr public.products%rowtype;
begin
  if uid is null then raise exception 'Silakan masuk ke akun terlebih dahulu.' using errcode = 'P0001'; end if;
  v := public._voucher_check(p_code, uid, false);
  if v.kind = 'free_item' then
    select * into pr from public.products where id = v.product_id and is_active = true;
    if not found then raise exception 'Bonus untuk voucher ini sedang tidak tersedia.' using errcode = 'P0001'; end if;
  end if;
  return jsonb_build_object(
    'code', v.code, 'kind', v.kind, 'percent', v.percent, 'min_subtotal', v.min_subtotal,
    'ends_at', v.ends_at,
    'item', case when v.kind = 'free_item' then jsonb_build_object(
      'name', pr.name, 'slug', pr.slug, 'image_url', pr.image_url, 'qty', v.free_qty,
      'color', v.color_name, 'motif', v.motif_name, 'size', v.size_name) end);
end $$;

-- ---------- Pasang voucher ke pesanan yang baru dibuat (di dalam transaksi create_order_voucher) ----------
create or replace function public._apply_voucher(p_order_id uuid, p_code text, p_uid uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v public.vouchers; o public.orders%rowtype; pr public.products%rowtype;
  cv jsonb; mv jsonb; sv jsonb; v_stock integer; v_unit numeric(14,2);
  v_new numeric(14,2); v_disc numeric(14,2) := 0; v_color text; v_motif text; v_size text;
begin
  v := public._voucher_check(p_code, p_uid, true);
  select * into o from public.orders where id = p_order_id and user_id = p_uid for update;
  if not found then raise exception 'Pesanan tidak ditemukan.' using errcode = 'P0001'; end if;
  if o.subtotal < v.min_subtotal then
    raise exception 'Voucher % berlaku untuk belanja minimal Rp %.', v.code, replace(to_char(v.min_subtotal, 'FM999,999,999,999'), ',', '.') using errcode = 'P0001';
  end if;

  if v.kind = 'percent' then
    -- Diskon dilebur ke harga per pcs (pembulatan per pcs, sama dengan lib/vouchers.ts)
    update public.order_items set
      unit_price = round(unit_price * (100 - v.percent) / 100),
      line_total = round(unit_price * (100 - v.percent) / 100) * qty,
      voucher_percent = v.percent
    where order_id = o.id and not is_free_gift;
    select coalesce(sum(line_total), 0) into v_new from public.order_items where order_id = o.id;
    v_disc := o.subtotal - v_new;
    perform set_config('app.order_init', o.id::text, true);
    update public.orders set subtotal = v_new, voucher_code = v.code, voucher_discount = v_disc where id = o.id;
    perform set_config('app.order_init', '', true);
  else
    select * into pr from public.products where id = v.product_id and is_active = true for update;
    if not found then raise exception 'Bonus untuk voucher ini sedang tidak tersedia.' using errcode = 'P0001'; end if;
    v_color := nullif(btrim(coalesce(v.color_name, '')), '');
    v_motif := nullif(btrim(coalesce(v.motif_name, '')), '');
    v_size  := nullif(btrim(coalesce(v.size_name, '')), '');
    cv := null; mv := null; sv := null;
    if jsonb_array_length(pr.colors) > 0 then
      cv := public._find_variant(pr.colors, v_color);
      if cv is null then raise exception 'Bonus untuk voucher ini sedang tidak tersedia (varian berubah).' using errcode = 'P0001'; end if;
    else v_color := null; end if;
    if jsonb_array_length(pr.motifs) > 0 then
      mv := public._find_variant(pr.motifs, v_motif);
      if mv is null then raise exception 'Bonus untuk voucher ini sedang tidak tersedia (varian berubah).' using errcode = 'P0001'; end if;
    else v_motif := null; end if;
    if jsonb_array_length(pr.sizes) > 0 then
      sv := public._find_variant(pr.sizes, v_size);
      if sv is null then raise exception 'Bonus untuk voucher ini sedang tidak tersedia (varian berubah).' using errcode = 'P0001'; end if;
    else v_size := null; end if;

    v_stock := case when sv is not null and jsonb_typeof(sv->'stock_qty') = 'number' then (sv->>'stock_qty')::numeric::integer else pr.stock_qty end;
    if cv is not null and jsonb_typeof(cv->'stock_qty') = 'number' then v_stock := least(v_stock, (cv->>'stock_qty')::numeric::integer); end if;
    if mv is not null and jsonb_typeof(mv->'stock_qty') = 'number' then v_stock := least(v_stock, (mv->>'stock_qty')::numeric::integer); end if;
    if v.free_qty > v_stock then raise exception 'Stok bonus voucher ini sedang habis.' using errcode = 'P0001'; end if;

    v_unit := coalesce(nullif(floor(coalesce((sv->>'price')::numeric, 0)), 0), nullif(floor(coalesce((sv->>'price_add')::numeric, 0)), 0), pr.price)
      + greatest(0, floor(coalesce((cv->>'price_add')::numeric, 0))) + greatest(0, floor(coalesce((mv->>'price_add')::numeric, 0)));

    update public.products set
      stock_qty = case when sv is not null and jsonb_typeof(sv->'stock_qty') = 'number' then stock_qty else stock_qty - v.free_qty end,
      sizes  = public._adjust_variant_stock(sizes,  v_size,  -v.free_qty),
      colors = public._adjust_variant_stock(colors, v_color, -v.free_qty),
      motifs = public._adjust_variant_stock(motifs, v_motif, -v.free_qty),
      updated_at = now()
    where id = pr.id;

    insert into public.order_items (order_id, product_id, product_name, product_slug, category, image_url, color_name, motif_name, size_name,
                                    unit_price, qty, line_total, base_unit_price, discount_percent, is_free_gift)
    values (o.id, pr.id, pr.name, pr.slug, pr.category,
            coalesce(nullif(mv->>'image_url', ''), nullif(sv->>'image_url', ''), nullif(cv->>'image_url', ''), pr.image_url, ''),
            v_color, v_motif, coalesce(v_size, nullif(pr.size, '')), 0, v.free_qty, 0, greatest(v_unit, 0), 0, true);
    v_disc := greatest(v_unit, 0) * v.free_qty;
    update public.orders set voucher_code = v.code, voucher_discount = v_disc where id = o.id;
  end if;

  insert into public.voucher_redemptions (voucher_id, order_id, user_id, code, discount_amount)
  values (v.id, o.id, p_uid, v.code, v_disc);
  return jsonb_build_object('code', v.code, 'kind', v.kind, 'discount', v_disc);
end $$;

-- ---------- Buat pesanan + voucher (satu transaksi) ----------
create or replace function public.create_order_voucher(p_items jsonb, p_shipping jsonb, p_voucher text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r jsonb; oid uuid; vr jsonb;
begin
  if uid is null then raise exception 'Silakan masuk ke akun terlebih dahulu.' using errcode = 'P0001'; end if;
  r := public.create_order(p_items, p_shipping);
  if nullif(btrim(coalesce(p_voucher, '')), '') is null then return r; end if;
  select id into oid from public.orders where order_number = r->>'order_number' and user_id = uid;
  vr := public._apply_voucher(oid, p_voucher, uid);
  return r || jsonb_build_object('voucher', vr, 'total', (select subtotal from public.orders where id = oid));
end $$;

revoke all on function public._voucher_check(text, uuid, boolean) from public, anon, authenticated;
revoke all on function public._apply_voucher(uuid, text, uuid) from public, anon, authenticated;
revoke all on function public.vouchers_before_write() from public, anon, authenticated;
revoke all on function public.voucher_info(text) from public, anon;
revoke all on function public.create_order_voucher(jsonb, jsonb, text) from public, anon;
grant execute on function public.voucher_info(text) to authenticated;
grant execute on function public.create_order_voucher(jsonb, jsonb, text) to authenticated;

notify pgrst, 'reload schema';
