import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { safeNext } from '@/lib/orders';
import { siteUrl } from '@/lib/site';

const RESET_PATH = '/akun/reset-password';

/**
 * Tujuan link dari email Supabase (verifikasi pendaftaran, reset password, ganti email).
 * Menukar kode/token sekali pakai menjadi sesi login, lalu mengarahkan ke halaman internal
 * dengan penanda hasil (?auth=...) supaya user selalu melihat info berhasil/gagal.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  // Di server standalone (Hostinger) request.nextUrl.origin bernilai http://0.0.0.0:3000 → link email jadi rusak.
  // Pakai domain resmi, kecuali saat uji lokal di localhost.
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? '';
  const origin = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? `http://${host}` : siteUrl;
  const next = safeNext(searchParams.get('next'));
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const isReset = type === 'recovery' || next.startsWith(RESET_PATH);

  const go = (path: string, flag: Record<string, string>) => {
    const url = new URL(path, origin);
    for (const [k, v] of Object.entries(flag)) url.searchParams.set(k, v);
    const res = NextResponse.redirect(url);
    res.headers.set('Cache-Control', 'no-store');
    return res;
  };
  const fail = (err?: { code?: string; message?: string } | null) => {
    const expired = err?.code === 'otp_expired' || /expired/i.test(err?.message || '');
    const reason = expired ? 'expired' : 'link';
    // Link reset gagal → langsung ke halaman minta link baru; link verifikasi gagal → halaman masuk
    return isReset ? go('/akun/lupa-password', { e: reason }) : go('/akun/masuk', { e: reason, ...(type ? { t: type } : {}) });
  };

  try {
    const supabase = await createClient();
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) return fail(error);
    } else if (tokenHash && type) {
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
      if (error) return fail(error);
    } else return fail();
  } catch { return fail(); }

  if (isReset) return go(RESET_PATH, {});
  if (type === 'email_change') return go(next, { auth: 'email' });
  return go(next, { auth: 'verified' });
}
