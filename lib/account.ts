import { cache } from 'react';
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
  const profile = toProfile(await loadProfileRow(user.id));
  return { supabase, user, profile };
}

/** Profile row to the form shape (username only when the column exists). */
export function toProfile(data: Record<string, unknown> | null): Profile {
  const raw = (data ?? {}) as Record<string, unknown>;
  return {
    ...EMPTY_PROFILE,
    full_name: String(raw.full_name ?? ''), phone: String(raw.phone ?? ''), company: String(raw.company ?? ''),
    address: String(raw.address ?? ''), city: String(raw.city ?? ''), postal_code: String(raw.postal_code ?? ''),
    ...('username' in raw ? { username: (raw.username as string | null) ?? '' } : {}),
  };
}

/** The user's profile row, fetched once per request (shared by the account layout and the page). */
export const loadProfileRow = cache(async (userId: string) => {
  const { supabase } = await getSessionUser();
  if (!supabase) return null;
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  return data as Record<string, unknown> | null;
});

/** Session check only (for pages that don't need the profile). Same redirect rules as requireCustomer. */
export async function requireSession(path: string) {
  const { supabase, user } = await getSessionUser();
  if (!supabase || !user) redirect(`/akun/masuk?next=${encodeURIComponent(path)}`);
  return { supabase, user };
}
