-- =====================================================================
-- LIVE CHAT (aman dijalankan berulang)
-- Jalankan di Supabase → SQL Editor SETELAH security.sql (memakai public.is_admin()).
--
-- Cara kerja:
--  * Pengunjung TIDAK perlu login. Saat mulai chat, browser menerima "token" acak
--    (disimpan di localStorage) dan hanya bisa membaca/menulis percakapannya sendiri
--    lewat fungsi-fungsi di bawah. Tabel chat tidak bisa diakses langsung oleh anon.
--  * Admin (is_admin) bisa membaca semua percakapan dan membalas dari /admin → Live Chat.
--  * Status CS online = admin menyalakan "Online" di panel DAN panel itu masih terbuka
--    (detak tiap 30 detik). Kalau panel ditutup, status otomatis offline setelah ±90 detik
--    dan pengunjung diarahkan ke WhatsApp.
-- =====================================================================

create table if not exists public.chat_threads (
  id uuid primary key default gen_random_uuid(),
  visitor_token uuid not null unique default gen_random_uuid(),
  visitor_name text not null default '' check (char_length(visitor_name) <= 60),
  visitor_contact text not null default '' check (char_length(visitor_contact) <= 60),
  page_url text not null default '' check (char_length(page_url) <= 300),
  status text not null default 'open' check (status in ('open', 'closed')),
  unread_admin integer not null default 0,
  unread_visitor integer not null default 0,
  last_message text not null default '',
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists chat_threads_last_idx on public.chat_threads (last_message_at desc);

create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  thread_id uuid not null references public.chat_threads(id) on delete cascade,
  sender text not null check (sender in ('visitor', 'admin')),
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_thread_idx on public.chat_messages (thread_id, id);

-- Satu baris status CS
create table if not exists public.chat_presence (
  id integer primary key default 1 check (id = 1),
  online boolean not null default false,
  last_seen timestamptz not null default now(),
  greeting text not null default 'Halo! Ada yang bisa kami bantu soal goodie bag?' check (char_length(greeting) <= 200)
);
insert into public.chat_presence (id) values (1) on conflict (id) do nothing;

alter table public.chat_threads enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_presence enable row level security;
revoke all on public.chat_threads, public.chat_messages, public.chat_presence from anon, authenticated;
grant select, update, delete on public.chat_threads to authenticated;
grant select, insert on public.chat_messages to authenticated;
grant select, update on public.chat_presence to authenticated;

drop policy if exists "chat threads admin" on public.chat_threads;
create policy "chat threads admin" on public.chat_threads for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "chat messages admin read" on public.chat_messages;
create policy "chat messages admin read" on public.chat_messages for select to authenticated using (public.is_admin());
drop policy if exists "chat messages admin write" on public.chat_messages;
create policy "chat messages admin write" on public.chat_messages for insert to authenticated with check (public.is_admin() and sender = 'admin');
drop policy if exists "chat presence admin" on public.chat_presence;
create policy "chat presence admin" on public.chat_presence for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Setiap pesan baru memperbarui ringkasan percakapan
create or replace function public._chat_after_message()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.chat_threads set
    last_message = left(new.body, 140),
    last_message_at = new.created_at,
    status = 'open',
    unread_admin = case when new.sender = 'visitor' then unread_admin + 1 else 0 end,
    unread_visitor = case when new.sender = 'admin' then unread_visitor + 1 else unread_visitor end
  where id = new.thread_id;
  return new;
end $$;
drop trigger if exists chat_after_message on public.chat_messages;
create trigger chat_after_message after insert on public.chat_messages for each row execute function public._chat_after_message();

-- ---------- Fungsi untuk pengunjung (anon) ----------
create or replace function public.chat_status()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('online', online and last_seen > now() - interval '90 seconds', 'greeting', greeting)
  from public.chat_presence where id = 1;
$$;

create or replace function public.chat_start(p_name text, p_contact text, p_body text, p_page text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare t public.chat_threads; v_body text := btrim(coalesce(p_body, ''));
begin
  if char_length(v_body) < 1 or char_length(v_body) > 1000 then raise exception 'Pesan wajib diisi (maks. 1000 huruf).' using errcode = 'P0001'; end if;
  if char_length(btrim(coalesce(p_name, ''))) < 2 then raise exception 'Nama wajib diisi.' using errcode = 'P0001'; end if;
  -- Anti-spam sederhana: batasi percakapan baru di seluruh website
  if (select count(*) from public.chat_threads where created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Sedang banyak chat masuk. Coba lagi sebentar, atau hubungi kami lewat WhatsApp.' using errcode = 'P0001';
  end if;
  insert into public.chat_threads (visitor_name, visitor_contact, page_url)
  values (left(btrim(p_name), 60), left(btrim(coalesce(p_contact, '')), 60), left(coalesce(p_page, ''), 300))
  returning * into t;
  insert into public.chat_messages (thread_id, sender, body) values (t.id, 'visitor', v_body);
  return jsonb_build_object('token', t.visitor_token);
end $$;

create or replace function public.chat_send(p_token uuid, p_body text)
returns boolean language plpgsql security definer set search_path = public as $$
declare tid uuid; v_body text := btrim(coalesce(p_body, ''));
begin
  if char_length(v_body) < 1 or char_length(v_body) > 1000 then raise exception 'Pesan wajib diisi (maks. 1000 huruf).' using errcode = 'P0001'; end if;
  select id into tid from public.chat_threads where visitor_token = p_token;
  if tid is null then raise exception 'Percakapan tidak ditemukan. Mulai chat baru.' using errcode = 'P0001'; end if;
  if (select count(*) from public.chat_messages where thread_id = tid and sender = 'visitor' and created_at > now() - interval '1 minute') >= 15 then
    raise exception 'Terlalu banyak pesan. Tunggu sebentar.' using errcode = 'P0001';
  end if;
  insert into public.chat_messages (thread_id, sender, body) values (tid, 'visitor', v_body);
  return true;
end $$;

-- Ambil pesan setelah id tertentu (polling) + tandai pesan admin sudah dibaca
create or replace function public.chat_fetch(p_token uuid, p_after bigint default 0)
returns jsonb language plpgsql security definer set search_path = public as $$
declare tid uuid; msgs jsonb;
begin
  select id into tid from public.chat_threads where visitor_token = p_token;
  if tid is null then return jsonb_build_object('found', false); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'sender', sender, 'body', body, 'at', created_at) order by id), '[]'::jsonb)
    into msgs from (select * from public.chat_messages where thread_id = tid and id > coalesce(p_after, 0) order by id limit 200) m;
  update public.chat_threads set unread_visitor = 0 where id = tid and unread_visitor > 0;
  return jsonb_build_object('found', true, 'messages', msgs);
end $$;

revoke all on function public.chat_status(), public.chat_start(text, text, text, text), public.chat_send(uuid, text), public.chat_fetch(uuid, bigint) from public;
revoke all on function public._chat_after_message() from public, anon, authenticated;
grant execute on function public.chat_status(), public.chat_start(text, text, text, text), public.chat_send(uuid, text), public.chat_fetch(uuid, bigint) to anon, authenticated;

notify pgrst, 'reload schema';
