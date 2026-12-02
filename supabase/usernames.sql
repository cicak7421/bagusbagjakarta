-- Username untuk login (login bisa pakai username ATAU email). Aman dijalankan berulang.
-- Jalankan sekali di Supabase → SQL Editor.
--
-- - profiles.username: huruf kecil/angka/titik/garis bawah, 3–20 karakter, unik. Boleh kosong (akun lama).
-- - Pencocokan username → email untuk login dilakukan di SERVER (app/api/auth/login) dengan secret key,
--   jadi email pengguna lain tidak pernah dikirim ke browser.

alter table public.profiles add column if not exists username text;

do $$ begin
  alter table public.profiles add constraint profiles_username_format
    check (username is null or username ~ '^[a-z0-9_.]{3,20}$');
exception when duplicate_object then null; end $$;

create unique index if not exists profiles_username_key on public.profiles (username);

-- Profil otomatis saat mendaftar: sekarang ikut menyimpan username dari form pendaftaran.
-- Kalau username ternyata sudah dipakai (balapan dua pendaftar), profil tetap dibuat tanpa username.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_name text := left(coalesce(new.raw_user_meta_data->>'full_name', ''), 80);
  v_phone text := left(regexp_replace(coalesce(new.raw_user_meta_data->>'phone', ''), '[^0-9+]', '', 'g'), 20);
  v_user text := lower(nullif(trim(coalesce(new.raw_user_meta_data->>'username', '')), ''));
begin
  if v_user is not null and v_user !~ '^[a-z0-9_.]{3,20}$' then v_user := null; end if;
  begin
    insert into public.profiles (id, full_name, phone, username) values (new.id, v_name, v_phone, v_user)
    on conflict (id) do nothing;
  exception when unique_violation then
    insert into public.profiles (id, full_name, phone) values (new.id, v_name, v_phone)
    on conflict (id) do nothing;
  end;
  return new;
exception when others then
  return new; -- pendaftaran tidak boleh gagal hanya karena profil
end $$;

notify pgrst, 'reload schema';
