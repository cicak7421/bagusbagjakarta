import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { noStore } from '@/lib/session';
import { USERNAME_RE } from '@/lib/username';

export const dynamic = 'force-dynamic';
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: noStore });

/**
 * GET /api/auth/username?u=nama → { available, supported }.
 * Dipakai form pendaftaran & profil untuk memberi tahu kalau username sudah dipakai. Hanya menjawab ada/tidak.
 */
export async function GET(request: Request) {
  const u = (new URL(request.url).searchParams.get('u') ?? '').trim().toLowerCase();
  if (!USERNAME_RE.test(u)) return json({ available: false, supported: true, invalid: true });
  const admin = createAdminClient();
  if (!admin) return json({ available: true, supported: false });
  const { data, error } = await admin.from('profiles').select('id').eq('username', u).maybeSingle();
  if (error) return json({ available: true, supported: false });
  return json({ available: !data, supported: true });
}
