-- =====================================================================
-- LIVE CHAT: HAPUS OTOMATIS RIWAYAT CHAT (aman dijalankan berulang)
-- Jalankan di Supabase → SQL Editor SETELAH live-chat.sql.
--
-- Percakapan yang TIDAK ADA PESAN BARU selama 7 hari dihapus permanen (beserta pesannya).
-- Pembersihan berjalan otomatis:
--   1) setiap kali ada chat baru dimulai (chat_start),
--   2) setiap kali admin membuka menu Live Chat,
--   3) tiap jam lewat pg_cron, kalau ekstensi pg_cron aktif (Database → Extensions → pg_cron).
-- Ubah angka 7 di bawah kalau ingin masa simpan lain.
-- =====================================================================

create or replace function public.chat_cleanup()
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  delete from public.chat_threads where last_message_at < now() - interval '7 days';
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.chat_cleanup() from public, anon;
grant execute on function public.chat_cleanup() to authenticated;   -- dipanggil panel admin (aman: hanya menghapus yang sudah lewat 7 hari)

-- chat_start ikut membersihkan (versi sama dengan live-chat.sql + satu baris cleanup)
create or replace function public.chat_start(p_name text, p_contact text, p_body text, p_page text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare t public.chat_threads; v_body text := btrim(coalesce(p_body, ''));
begin
  if char_length(v_body) < 1 or char_length(v_body) > 1000 then raise exception 'Pesan wajib diisi (maks. 1000 huruf).' using errcode = 'P0001'; end if;
  if char_length(btrim(coalesce(p_name, ''))) < 2 then raise exception 'Nama wajib diisi.' using errcode = 'P0001'; end if;
  if (select count(*) from public.chat_threads where created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Sedang banyak chat masuk. Coba lagi sebentar, atau hubungi kami lewat WhatsApp.' using errcode = 'P0001';
  end if;
  perform public.chat_cleanup();
  insert into public.chat_threads (visitor_name, visitor_contact, page_url)
  values (left(btrim(p_name), 60), left(btrim(coalesce(p_contact, '')), 60), left(coalesce(p_page, ''), 300))
  returning * into t;
  insert into public.chat_messages (thread_id, sender, body) values (t.id, 'visitor', v_body);
  return jsonb_build_object('token', t.visitor_token);
end $$;
revoke all on function public.chat_start(text, text, text, text) from public;
grant execute on function public.chat_start(text, text, text, text) to anon, authenticated;

-- Jadwal tiap jam (hanya kalau pg_cron sudah aktif; kalau belum, bagian ini dilewati tanpa error)
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'chat-cleanup';
    perform cron.schedule('chat-cleanup', '17 * * * *', 'select public.chat_cleanup()');
  end if;
exception when others then
  raise notice 'pg_cron tidak tersedia, pembersihan tetap jalan lewat chat_start & panel admin.';
end $$;

notify pgrst, 'reload schema';
