import { NextResponse } from 'next/server';
import { getSessionUser, noStore } from '@/lib/session';
import { createAdminClient } from '@/lib/supabase/admin';
import { dokuConfigured, getDokuStatus } from '@/lib/doku';
import { applyPaymentStatus } from '@/lib/payment-sync';
import { expectedPaid } from '@/lib/fees';
import { isOrderNumber } from '@/lib/orders';
import { applyFintarStatus, fintarConfigured, getFintarStatus, isFintarRef } from '@/lib/fintar';

export const dynamic = 'force-dynamic';
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: noStore });

/**
 * Status pembayaran pesanan milik customer yang login.
 * Kalau masih menunggu, tanya langsung ke DOKU (Check Status API). Jadi pesanan tetap terkonfirmasi
 * walaupun notifikasi (webhook) terlambat atau gagal terkirim.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ nomor: string }> }) {
  const { nomor } = await params;
  if (!isOrderNumber(nomor)) return json({ error: 'not-found' }, 404);
  const { supabase, user } = await getSessionUser();
  if (!supabase || !user) return json({ error: 'unauthorized' }, 401);

  const { data: own } = await supabase.from('orders').select('id,status,payment_status').eq('order_number', nomor).eq('user_id', user.id).maybeSingle();
  if (!own) return json({ error: 'not-found' }, 404);

  const admin = createAdminClient();
  if (own.payment_status === 'pending' && admin && fintarConfigured()) {
    const { data: o } = await admin.from('orders').select('id,status,payment_status,payment_ref,payment_transaction_id,total,admin_note').eq('id', own.id).single();
    if (o && isFintarRef(o.payment_ref) && o.payment_transaction_id) {
      const tx = await getFintarStatus(o.payment_transaction_id, o.payment_ref!);
      if (tx) {
        try {
          await applyFintarStatus(admin, o, tx, 'poll');
          const { data: fresh } = await admin.from('orders').select('status,payment_status').eq('id', o.id).single();
          if (fresh) return json(fresh);
        } catch (e) { console.error('[fintar] sync error', nomor, e instanceof Error ? e.message : e); }
      }
      return json({ status: own.status, payment_status: own.payment_status });
    }
  }
  if (own.payment_status === 'pending' && admin && dokuConfigured()) {
    const { data: o } = await admin.from('orders').select('id,status,payment_status,payment_ref,total,admin_note').eq('id', own.id).single();
    if (o?.payment_ref) {
      const tx = await getDokuStatus(o.payment_ref);
      if (tx) {
        try {
          await applyPaymentStatus(admin, o, tx, 'poll', expectedPaid(o.payment_ref, Number(o.total)));
          const { data: fresh } = await admin.from('orders').select('status,payment_status').eq('id', o.id).single();
          if (fresh) return json(fresh);
        } catch (e) { console.error('[doku] sync error', nomor, e instanceof Error ? e.message : e); }
      }
    }
  }
  return json({ status: own.status, payment_status: own.payment_status });
}
