import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { noStore, sameOrigin } from '@/lib/session';
import { USERNAME_RE } from '@/lib/username';
import { addFailure, clearFailures, clientIp, isLimited } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: noStore });
const WRONG = 'Username/email atau password salah.';

/**
 * Login pakai USERNAME. (Login pakai email tetap langsung dari browser ke Supabase.)
 * Username → email dicari di server dengan secret key, lalu login dilakukan di server (cookie sesi diset di sini).
 * Email pemilik username tidak pernah dikirim ke browser, dan pesan error dibuat sama untuk username
 * yang tidak ada maupun password yang salah.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: 'Permintaan tidak valid.' }, 403);
  let body: { username?: unknown; password?: unknown };
  try { body = await request.json(); } catch { return json({ error: 'Data tidak valid.' }, 400); }
  const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!USERNAME_RE.test(username) || !password || password.length > 200) return json({ error: WRONG }, 401);

  // Failed-attempt limit per username and per IP (Supabase only sees this server's IP for these logins).
  const kUser = `login:u:${username}`, kIp = `login:ip:${clientIp(request)}`;
  if (isLimited(kUser, 5) || isLimited(kIp, 20)) return json({ error: 'Terlalu banyak percobaan. Tunggu 15 menit lalu coba lagi.' }, 429);

  const admin = createAdminClient();
  if (!admin) return json({ error: 'Login dengan username belum aktif. Silakan masuk pakai email.' }, 503);

  const { data: prof, error } = await admin.from('profiles').select('id').eq('username', username).maybeSingle();
  if (error) {
    const missing = /username/.test(error.message) && /column|schema/i.test(error.message);
    return json({ error: missing ? 'Login dengan username belum aktif. Silakan masuk pakai email.' : 'Login sedang gangguan. Coba lagi sebentar lagi.' }, missing ? 503 : 500);
  }
  if (!prof) { addFailure(kUser, kIp); return json({ error: WRONG }, 401); }
  const { data: u } = await admin.auth.admin.getUserById(prof.id);
  const email = u?.user?.email;
  if (!email) { addFailure(kUser, kIp); return json({ error: WRONG }, 401); }

  const supabase = await createClient();
  const { error: e2 } = await supabase.auth.signInWithPassword({ email, password });
  if (e2) {
    if (/email not confirmed/i.test(e2.message || '')) return json({ error: 'Email akun ini belum diverifikasi. Buka link verifikasi di email kamu, atau masuk pakai email untuk kirim ulang link-nya.', code: 'unconfirmed' }, 403);
    if (e2.status === 429) return json({ error: 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.' }, 429);
    addFailure(kUser, kIp);
    return json({ error: WRONG }, 401);
  }
  clearFailures(kUser);
  return json({ ok: true });
}
