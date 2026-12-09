-- OPTIONAL, do not run yet.
-- Makes the database itself require the two-step login for admin writes: is_admin() is only true when
-- the session has entered the authenticator code (JWT claim aal = 'aal2').
-- Run this ONLY after every admin account has set up two-step login at /admin/keamanan,
-- otherwise admins without an authenticator can no longer save anything in the admin panel.
-- To undo: run the original definition from supabase/security.sql again.

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()))
     and coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2';
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
