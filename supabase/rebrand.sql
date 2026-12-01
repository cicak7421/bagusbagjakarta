-- =====================================================================
-- GANTI NAMA: Tre Joy Ease → Bagus-Bagus (merek), PT. Dinamika Abadi Indonesia (badan usaha)
-- Aman dijalankan berulang. Jalankan di Supabase → SQL Editor.
--  * Pengaturan website & artikel blog: teks lama diganti.
--  * Pesanan BARU bernomor BB-YYMMDD-XXXXXX. Pesanan lama (TJE-...) tetap berlaku apa adanya.
-- =====================================================================

update public.site_settings set
  company_name = 'PT. Dinamika Abadi Indonesia',
  tagline = replace(replace(replace(tagline, 'PT Tre Joy Ease Indonesia', 'PT. Dinamika Abadi Indonesia'), 'Tre Joy Ease Indonesia', 'Bagus-Bagus'), 'Tre Joy Ease', 'Bagus-Bagus'),
  about = replace(replace(replace(about, 'PT Tre Joy Ease Indonesia', 'PT. Dinamika Abadi Indonesia'), 'Tre Joy Ease Indonesia', 'Bagus-Bagus'), 'Tre Joy Ease', 'Bagus-Bagus'),
  hero_title = replace(replace(replace(hero_title, 'PT Tre Joy Ease Indonesia', 'PT. Dinamika Abadi Indonesia'), 'Tre Joy Ease Indonesia', 'Bagus-Bagus'), 'Tre Joy Ease', 'Bagus-Bagus'),
  hero_subtitle = replace(replace(replace(hero_subtitle, 'PT Tre Joy Ease Indonesia', 'PT. Dinamika Abadi Indonesia'), 'Tre Joy Ease Indonesia', 'Bagus-Bagus'), 'Tre Joy Ease', 'Bagus-Bagus'),
  whatsapp_message = replace(replace(replace(whatsapp_message, 'PT Tre Joy Ease Indonesia', 'PT. Dinamika Abadi Indonesia'), 'Tre Joy Ease Indonesia', 'Bagus-Bagus'), 'Tre Joy Ease', 'Bagus-Bagus'),
  payment_info = replace(replace(replace(payment_info, 'PT Tre Joy Ease Indonesia', 'PT. Dinamika Abadi Indonesia'), 'Tre Joy Ease Indonesia', 'Bagus-Bagus'), 'Tre Joy Ease', 'Bagus-Bagus'),
  page_sections = case when page_sections is null then null else (replace(replace(replace(page_sections::text, 'PT Tre Joy Ease Indonesia', 'PT. Dinamika Abadi Indonesia'), 'Tre Joy Ease Indonesia', 'Bagus-Bagus'), 'Tre Joy Ease', 'Bagus-Bagus'))::jsonb end,
  promo_popup = case when promo_popup is null then null else (replace(replace(replace(promo_popup::text, 'PT Tre Joy Ease Indonesia', 'PT. Dinamika Abadi Indonesia'), 'Tre Joy Ease Indonesia', 'Bagus-Bagus'), 'Tre Joy Ease', 'Bagus-Bagus'))::jsonb end,
  nav_links = case when nav_links is null then null else (replace(replace(replace(nav_links::text, 'PT Tre Joy Ease Indonesia', 'PT. Dinamika Abadi Indonesia'), 'Tre Joy Ease Indonesia', 'Bagus-Bagus'), 'Tre Joy Ease', 'Bagus-Bagus'))::jsonb end;

update public.blog_posts set
  title = replace(replace(replace(title, 'PT Tre Joy Ease Indonesia', 'PT. Dinamika Abadi Indonesia'), 'Tre Joy Ease Indonesia', 'Bagus-Bagus'), 'Tre Joy Ease', 'Bagus-Bagus'),
  excerpt = replace(replace(replace(excerpt, 'PT Tre Joy Ease Indonesia', 'PT. Dinamika Abadi Indonesia'), 'Tre Joy Ease Indonesia', 'Bagus-Bagus'), 'Tre Joy Ease', 'Bagus-Bagus'),
  content = replace(replace(replace(content, 'PT Tre Joy Ease Indonesia', 'PT. Dinamika Abadi Indonesia'), 'Tre Joy Ease Indonesia', 'Bagus-Bagus'), 'Tre Joy Ease', 'Bagus-Bagus'),
  author = replace(replace(replace(author, 'PT Tre Joy Ease Indonesia', 'PT. Dinamika Abadi Indonesia'), 'Tre Joy Ease Indonesia', 'Bagus-Bagus'), 'Tre Joy Ease', 'Bagus-Bagus'),
  meta_title = replace(replace(replace(meta_title, 'PT Tre Joy Ease Indonesia', 'PT. Dinamika Abadi Indonesia'), 'Tre Joy Ease Indonesia', 'Bagus-Bagus'), 'Tre Joy Ease', 'Bagus-Bagus'),
  meta_description = replace(replace(replace(meta_description, 'PT Tre Joy Ease Indonesia', 'PT. Dinamika Abadi Indonesia'), 'Tre Joy Ease Indonesia', 'Bagus-Bagus'), 'Tre Joy Ease', 'Bagus-Bagus')
where row_to_json(blog_posts)::text ilike '%tre joy ease%';

-- Nomor pesanan baru: awalan BB- (salinan create_order dari orders.sql, hanya awalan yang berubah)
create or replace function public.create_order(p_items jsonb, p_shipping jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_email text;
  it jsonb; pr public.products%rowtype;
  v_color text; v_motif text; v_size text; v_qty integer;
  cv jsonb; mv jsonb; sv jsonb;
  v_unit numeric(14,2); v_stock integer; v_subtotal numeric(14,2) := 0;
  v_name text := btrim(coalesce(p_shipping->>'name', ''));
  v_phone text := regexp_replace(coalesce(p_shipping->>'phone', ''), '[^0-9+]', '', 'g');
  v_address text := btrim(coalesce(p_shipping->>'address', ''));
  v_city text := btrim(coalesce(p_shipping->>'city', ''));
  v_postal text := btrim(coalesce(p_shipping->>'postal_code', ''));
  v_company text := btrim(coalesce(p_shipping->>'company', ''));
  v_notes text := btrim(coalesce(p_shipping->>'notes', ''));
  v_order_id uuid := gen_random_uuid();
  v_number text;
  v_enabled boolean;
begin
  if uid is null then raise exception 'Silakan masuk ke akun terlebih dahulu.' using errcode = 'P0001'; end if;

  select checkout_enabled into v_enabled from public.site_settings limit 1;
  if v_enabled is false then raise exception 'Checkout online sedang dinonaktifkan. Silakan pesan lewat WhatsApp.' using errcode = 'P0001'; end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 then raise exception 'Keranjang masih kosong.' using errcode = 'P0001'; end if;
  if jsonb_array_length(p_items) > 20 then raise exception 'Maksimal 20 jenis barang per pesanan.' using errcode = 'P0001'; end if;
  if char_length(v_name) < 3 or char_length(v_name) > 80 then raise exception 'Nama penerima wajib diisi (3-80 huruf).' using errcode = 'P0001'; end if;
  if v_phone !~ '^\+?[0-9]{8,15}$' then raise exception 'Nomor HP/WhatsApp tidak valid.' using errcode = 'P0001'; end if;
  if char_length(v_address) < 10 or char_length(v_address) > 300 then raise exception 'Alamat pengiriman wajib diisi lengkap (10-300 huruf).' using errcode = 'P0001'; end if;
  if char_length(v_city) < 2 or char_length(v_city) > 60 then raise exception 'Kota/kabupaten wajib diisi.' using errcode = 'P0001'; end if;
  if v_postal <> '' and v_postal !~ '^[0-9]{5}$' then raise exception 'Kode pos harus 5 angka.' using errcode = 'P0001'; end if;
  if char_length(v_company) > 80 or char_length(v_notes) > 500 then raise exception 'Nama perusahaan atau catatan terlalu panjang.' using errcode = 'P0001'; end if;

  -- Pesanan QRIS yang kodenya sudah pernah dibuat tapi tidak dibayar lebih dari 24 jam dibatalkan otomatis
  -- (stok kembali lewat trigger). Pesanan yang menunggu transfer manual TIDAK ikut dibatalkan: itu keputusan admin.
  update public.orders set status = 'cancelled', admin_note = btrim(admin_note || ' [Otomatis batal: QRIS tidak dibayar 24 jam]')
   where status = 'pending_payment' and payment_status in ('expired', 'failed', 'pending') and payment_method = 'qris' and payment_attempt > 0
     and created_at < now() - interval '24 hours'
     and (payment_expires_at is null or payment_expires_at < now());

  -- Anti-spam: batasi jumlah pesanan yang belum dibayar per akun
  if (select count(*) from public.orders where user_id = uid and status = 'pending_payment') >= 5 then
    raise exception 'Kamu masih punya 5 pesanan yang belum dibayar. Selesaikan atau batalkan dulu.' using errcode = 'P0001';
  end if;

  select email into v_email from auth.users where id = uid;

  -- Nomor pesanan unik: BB-YYMMDD-XXXXXX
  loop
    v_number := 'BB-' || to_char(now() at time zone 'Asia/Jakarta', 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (select 1 from public.orders where order_number = v_number);
  end loop;

  insert into public.orders (id, order_number, user_id, subtotal, total, customer_name, customer_phone, customer_email, company,
                             shipping_address, shipping_city, shipping_postal_code, notes)
  values (v_order_id, v_number, uid, 0, 0, v_name, v_phone, coalesce(v_email, ''), v_company, v_address, v_city, v_postal, v_notes);

  for it in select * from jsonb_array_elements(p_items) loop
    begin
      v_qty := (it->>'qty')::integer;
    exception when others then
      raise exception 'Jumlah barang tidak valid.' using errcode = 'P0001';
    end;
    v_color := nullif(btrim(coalesce(it->>'color', '')), '');
    v_motif := nullif(btrim(coalesce(it->>'motif', '')), '');
    v_size  := nullif(btrim(coalesce(it->>'size', '')), '');

    begin
      select * into pr from public.products where id = (it->>'product_id')::uuid and is_active = true for update;
    exception when invalid_text_representation then
      raise exception 'Produk tidak valid.' using errcode = 'P0001';
    end;
    if not found then raise exception 'Ada produk di keranjang yang sudah tidak tersedia. Perbarui keranjang kamu.' using errcode = 'P0001'; end if;

    -- Varian wajib dipilih kalau produknya punya pilihan
    cv := null; mv := null; sv := null;
    if jsonb_array_length(pr.colors) > 0 then
      cv := public._find_variant(pr.colors, v_color);
      if cv is null then raise exception 'Pilihan warna untuk "%" tidak tersedia lagi.', pr.name using errcode = 'P0001'; end if;
    else v_color := null; end if;
    if jsonb_array_length(pr.motifs) > 0 then
      mv := public._find_variant(pr.motifs, v_motif);
      if mv is null then raise exception 'Pilihan motif untuk "%" tidak tersedia lagi.', pr.name using errcode = 'P0001'; end if;
    else v_motif := null; end if;
    if jsonb_array_length(pr.sizes) > 0 then
      sv := public._find_variant(pr.sizes, v_size);
      if sv is null then raise exception 'Pilihan ukuran untuk "%" tidak tersedia lagi.', pr.name using errcode = 'P0001'; end if;
    else v_size := null; end if;

    -- Harga per pcs: harga ukuran (kalau ada) atau harga produk + tambahan warna & motif. Sama dengan lib/variants.ts
    v_unit := coalesce(
        nullif(floor(coalesce((sv->>'price')::numeric, 0)), 0),
        nullif(floor(coalesce((sv->>'price_add')::numeric, 0)), 0),
        pr.price)
      + greatest(0, floor(coalesce((cv->>'price_add')::numeric, 0)))
      + greatest(0, floor(coalesce((mv->>'price_add')::numeric, 0)));
    if v_unit <= 0 then raise exception 'Harga "%" belum tersedia. Silakan hubungi admin lewat WhatsApp.', pr.name using errcode = 'P0001'; end if;

    -- Stok efektif: stok ukuran menggantikan stok produk; warna & motif membatasi lagi
    v_stock := case when sv is not null and jsonb_typeof(sv->'stock_qty') = 'number' then (sv->>'stock_qty')::numeric::integer else pr.stock_qty end;
    if cv is not null and jsonb_typeof(cv->'stock_qty') = 'number' then v_stock := least(v_stock, (cv->>'stock_qty')::numeric::integer); end if;
    if mv is not null and jsonb_typeof(mv->'stock_qty') = 'number' then v_stock := least(v_stock, (mv->>'stock_qty')::numeric::integer); end if;

    if v_qty is null or v_qty < pr.min_order then raise exception 'Minimal order "%" adalah % pcs.', pr.name, pr.min_order using errcode = 'P0001'; end if;
    if v_qty > 100000 then raise exception 'Jumlah "%" terlalu besar. Untuk order besar hubungi admin lewat WhatsApp.', pr.name using errcode = 'P0001'; end if;
    if v_qty > v_stock then raise exception 'Stok "%" tinggal % pcs. Kurangi jumlah atau hubungi admin untuk pre-order.', pr.name, greatest(v_stock, 0) using errcode = 'P0001'; end if;

    update public.products set
      stock_qty = case when sv is not null and jsonb_typeof(sv->'stock_qty') = 'number' then stock_qty else stock_qty - v_qty end,
      sizes  = public._adjust_variant_stock(sizes,  v_size,  -v_qty),
      colors = public._adjust_variant_stock(colors, v_color, -v_qty),
      motifs = public._adjust_variant_stock(motifs, v_motif, -v_qty),
      updated_at = now()
    where id = pr.id;

    insert into public.order_items (order_id, product_id, product_name, product_slug, category, image_url, color_name, motif_name, size_name, unit_price, qty, line_total)
    values (v_order_id, pr.id, pr.name, pr.slug, pr.category,
            coalesce(nullif(mv->>'image_url', ''), nullif(sv->>'image_url', ''), nullif(cv->>'image_url', ''), pr.image_url, ''),
            v_color, v_motif, coalesce(v_size, nullif(pr.size, '')), v_unit, v_qty, v_unit * v_qty);
    v_subtotal := v_subtotal + v_unit * v_qty;
  end loop;

  -- subtotal dikunci trigger untuk UPDATE biasa, jadi diisi lewat jalur khusus di bawah
  perform set_config('app.order_init', v_order_id::text, true);
  update public.orders set subtotal = v_subtotal where id = v_order_id;
  perform set_config('app.order_init', '', true);

  return jsonb_build_object('order_number', v_number, 'total', v_subtotal);
end $$;

notify pgrst, 'reload schema';
