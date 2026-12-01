-- =====================================================================
-- Perbaikan status online Live Chat (jalankan sekali di Supabase SQL Editor)
--  1. last_seen selalu diisi jam SERVER (bukan jam HP/laptop CS yang bisa meleset).
--  2. Toleransi detak 90 → 150 detik (browser memperlambat timer di tab latar belakang).
-- Aman dijalankan ulang.
-- =====================================================================

create or replace function public._chat_presence_touch()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.online then new.last_seen := now(); end if;
  return new;
end $$;

drop trigger if exists chat_presence_touch on public.chat_presence;
create trigger chat_presence_touch before insert or update on public.chat_presence
for each row execute function public._chat_presence_touch();

revoke all on function public._chat_presence_touch() from public, anon, authenticated;

create or replace function public.chat_status()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('online', online and last_seen > now() - interval '150 seconds', 'greeting', greeting)
  from public.chat_presence where id = 1;
$$;
revoke all on function public.chat_status() from public;
grant execute on function public.chat_status() to anon, authenticated;
