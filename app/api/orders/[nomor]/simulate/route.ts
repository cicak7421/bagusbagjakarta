import { NextResponse } from 'next/server';
import { getSessionUser, noStore, sameOrigin } from '@/lib/session';
import { createAdminClient } from '@/lib/supabase/admin';
import { fintarEnabledFor, fintarIsTest, isFintarRef } from '@/lib/fintar';
import { isOrderNumber } from '@/lib/orders';

export const dynamic = 'force-dynamic';
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: noStore });

/**
 * HANYA SANDBOX (key ft_test_): simulasikan pembayaran berhasil untuk tagihan Fintar aktif pesanan ini,
 * supaya alur bisa dites tanpa uang sungguhan. Dengan key live endpoint ini selalu menolak.
 */
export async function POST(request: Request, { params }: { params: Promise<{ nomor: string }> }) {
  if (!sameOrigin(request)) return json({ error: 'Permintaan tidak valid.' }, 403);
  if (!fintarIsTest()) return json({ error: 'not-sandbox' }, 404);
  const { nomor } = await params;
  if (!isOrderNumber(nomor)) return json({ error: 'not-found' }, 404);
  const { supabase, user } = await getSessionUser();
  if (!supabase || !user || !fintarEnabledFor(user.email)) return json({ error: 'unauthorized' }, 401);
  const { data: own } = await supabase.from('orders').select('id').eq('order_number', nomor).eq('user_id', user.id).maybeSingle();
  const admin = createAdminClient();
  if (!own || !admin) return json({ error: 'not-found' }, 404);
  const { data: o } = await admin.from('orders').select('payment_ref,payment_qr_url,payment_status').eq('id', own.id).single();
  const token = o?.payment_qr_url?.match(/^https:\/\/[a-z0-9.-]*fintar\.id\/p\/([A-Za-z0-9_-]+)$/)?.[1];
  if (!o || o.payment_status !== 'pending' || !isFintarRef(o.payment_ref) || !token) return json({ error: 'Tidak ada tagihan aktif.' }, 409);
  const res = await fetch(`https://api.fintar.id/api/v1/checkout/${token}/simulate-payment`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ outcome: 'succeeded' }), cache: 'no-store', signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  return res?.ok ? json({ ok: true }) : json({ error: 'Simulasi gagal.' }, 502);
}
