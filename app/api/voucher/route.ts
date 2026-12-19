import { NextResponse } from 'next/server';
import { getSessionUser, noStore, sameOrigin } from '@/lib/session';
import { addFailure, clientIp, isLimited } from '@/lib/rate-limit';
import { cleanVoucherCode, normalizeVoucherInfo, VOUCHER_CODE_RE } from '@/lib/vouchers';

export const dynamic = 'force-dynamic';
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: noStore });
const MAX_FAILS = 15;

/**
 * Cek kode voucher untuk pratinjau di checkout (butuh login). Potongan final tetap dihitung database
 * saat pesanan dibuat (create_order_voucher). Percobaan kode salah dibatasi per akun & IP supaya kode tidak bisa ditebak.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: 'Permintaan tidak valid.' }, 403);
  const { supabase, user } = await getSessionUser();
  if (!supabase || !user) return json({ error: 'Sesi login habis. Silakan masuk lagi.' }, 401);
  const keys = [`v:u:${user.id}`, `v:ip:${clientIp(request)}`];
  if (keys.some(k => isLimited(k, MAX_FAILS))) return json({ error: 'Terlalu banyak percobaan kode voucher. Coba lagi 15 menit lagi.' }, 429);

  const body = (await request.json().catch(() => ({}))) as { code?: unknown };
  const code = cleanVoucherCode(body.code);
  if (!VOUCHER_CODE_RE.test(code)) { addFailure(...keys); return json({ error: 'Kode voucher tidak ditemukan atau sudah tidak berlaku.' }, 404); }

  const { data, error } = await supabase.rpc('voucher_info', { p_code: code });
  if (error) {
    if (error.code === 'P0001') { addFailure(...keys); return json({ error: error.message }, 422); }
    console.error('[voucher] cek gagal', error.message);
    return json({ error: 'Voucher belum bisa dicek. Coba lagi sebentar lagi.' }, 503);
  }
  const info = normalizeVoucherInfo(data);
  if (!info) return json({ error: 'Kode voucher tidak ditemukan atau sudah tidak berlaku.' }, 404);
  return json({ voucher: info });
}
