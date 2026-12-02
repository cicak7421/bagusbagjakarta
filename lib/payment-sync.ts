import type { SupabaseClient } from '@supabase/supabase-js';

export type PayableOrder = { id: string; status: string; payment_status: string; payment_ref: string | null; total: number | string; admin_note?: string | null };

/** Status pembayaran yang sudah dinormalkan dari payment gateway (lihat lib/doku.ts → toPaymentTx). */
export type PaymentTxStatus = 'paid' | 'pending' | 'expired' | 'failed' | 'refunded';
export type PaymentTx = {
  /** Nomor tagihan di gateway (= orders.payment_ref, mis. "BB-123456-ABC123-1"). */
  ref: string;
  status: PaymentTxStatus;
  /** Status asli dari gateway, dicatat di payment_events. */
  rawStatus: string;
  amount: number;
  transactionId: string | null;
  channel?: string | null;
  payload: unknown;
};

/**
 * Terapkan status transaksi ke pesanan. Dipakai webhook dan pengecekan status.
 * Idempotent: notifikasi yang sama dikirim berkali-kali tidak mengubah apa-apa lagi.
 * `db` harus client admin (secret key) karena customer tidak boleh mengubah pesanan.
 */
export async function applyPaymentStatus(db: SupabaseClient, order: PayableOrder, tx: PaymentTx, source: 'webhook' | 'poll', expectedAmount?: number) {
  if (!order.payment_ref || tx.ref !== order.payment_ref) return { changed: false, reason: 'ref-mismatch' };
  const log = (transaction_status: string) => db.from('payment_events').insert({ order_id: order.id, payment_ref: order.payment_ref, transaction_status, source, payload: tx.payload });

  if (tx.status === 'paid') {
    // Nominal yang dibayar harus sama persis dengan tagihan (total pesanan + biaya layanan metode bayar, lihat lib/fees.ts)
    if (Math.round(tx.amount) !== Math.round(expectedAmount ?? Number(order.total))) {
      await log('amount_mismatch');
      return { changed: false, reason: 'amount-mismatch' };
    }
    if (order.payment_status === 'paid') return { changed: false, reason: 'already-paid' };
    const note = order.status === 'cancelled'
      ? `${order.admin_note ?? ''} [PERHATIAN: pembayaran masuk setelah pesanan dibatalkan. Hubungi customer / refund]`.trim()
      : undefined;
    const { data, error } = await db.from('orders')
      .update({ payment_status: 'paid', paid_at: new Date().toISOString(), payment_transaction_id: tx.transactionId, ...(note ? { admin_note: note } : {}) })
      .eq('id', order.id).neq('payment_status', 'paid').select('id');
    if (error) throw new Error(error.message);
    if (data?.length) await log(tx.rawStatus);
    return { changed: !!data?.length, reason: 'paid' };
  }

  const next = tx.status === 'pending' ? null : tx.status;
  if (!next) return { changed: false, reason: 'pending' };
  // expired/failed hanya menimpa tagihan yang masih menunggu; refund hanya menimpa yang sudah lunas
  const from = next === 'refunded' ? 'paid' : 'pending';
  if (order.payment_status !== from) return { changed: false, reason: 'ignored' };
  const { data, error } = await db.from('orders').update({ payment_status: next })
    .eq('id', order.id).eq('payment_status', from).eq('payment_ref', order.payment_ref).select('id');
  if (error) throw new Error(error.message);
  if (data?.length) await log(tx.rawStatus);
  return { changed: !!data?.length, reason: next };
}
