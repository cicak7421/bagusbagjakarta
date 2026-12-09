import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/session';
import { EMPTY_PROFILE, type Profile } from '@/components/account-view';

/**
 * Session + profile for the logged-in customer pages (server only).
 * Redirects to the login page (with a safe `next`) when there is no verified session.
 * Reads only the user's own row; RLS enforces the same on the database side.
 */
export async function requireCustomer(path: string) {
  const { supabase, user } = await getSessionUser();
  if (!supabase || !user) redirect(`/akun/masuk?next=${encodeURIComponent(path)}`);
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  const raw = (data ?? {}) as Record<string, unknown>;
  const profile: Profile = {
    ...EMPTY_PROFILE,
    full_name: String(raw.full_name ?? ''), phone: String(raw.phone ?? ''), company: String(raw.company ?? ''),
    address: String(raw.address ?? ''), city: String(raw.city ?? ''), postal_code: String(raw.postal_code ?? ''),
    ...('username' in raw ? { username: (raw.username as string | null) ?? '' } : {}),
  };
  return { supabase, user, profile };
}
