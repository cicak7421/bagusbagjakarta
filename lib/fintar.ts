import { createHmac, timingSafeEqual } from 'node:crypto';
import type { PaymentTx, PaymentTxStatus } from '@/lib/payment-sync';

/**
 * Fintar (https://fintar.id/docs/api) — payment gateway kedua di samping DOKU. HANYA dijalankan di server.
 *
 * Env (tanpa awalan NEXT_PUBLIC_, isi di Hostinger hPanel → Node.js app → Environment variables):
 *   FINTAR_SECRET_KEY      API key dari dashboard Fintar (Developer). ft_test_... = Sandbox, ft_live_... = Live.
 *   FINTAR_WEBHOOK_SECRET  Signing secret endpoint webhook (Developer → Webhook). URL: https://DOMAIN/api/fintar/webhook
 *   FINTAR_TEST_EMAILS     Daftar email (pisah koma) akun yang boleh melihat opsi Fintar. Dipakai untuk demo/reviewer.
 *   FINTAR_PUBLIC          "false" = sembunyikan Fintar dari pembeli biasa walau key-nya ft_live_ (default: tampil).
 *
 * Selama key masih ft_test_ (sandbox), opsi Fintar HANYA tampil untuk email di FINTAR_TEST_EMAILS,
 * jadi pembeli sungguhan tidak pernah melihat pembayaran sandbox. Checkout DOKU tidak berubah.
 */
const API = 'https://api.fintar.id';
const key = () => process.env.FINTAR_SECRET_KEY?.trim() || '';
const webhookSecret = () => process.env.FINTAR_WEBHOOK_SECRET?.trim() || '';

export const fintarConfigured = () => /^ft_(test|live)_/.test(key());
export const fintarIsTest = () => key().startsWith('ft_test_');
export const FINTAR_PAYMENT_MINUTES = 60;

/** Boleh bayar lewat Fintar? Sandbox (ft_test_): hanya akun tes. Live (ft_live_): semua pembeli, kecuali FINTAR_PUBLIC=false. */
export function fintarEnabledFor(email: string | null | undefined) {
  if (!fintarConfigured()) return false;
  const e = (email || '').trim().toLowerCase();
  const testers = (process.env.FINTAR_TEST_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  if (e && testers.includes(e)) return true;
  return !fintarIsTest() && process.env.FINTAR_PUBLIC !== 'false';
}

type FintarTx = {
  id?: string; status?: string; amount?: number; net?: number; fee?: number; fee_bearer?: string; external_id?: string | null; checkout_url?: string; expires_at?: string;
  livemode?: boolean; paid_at?: string | null; payment_request_id?: string;
  payment?: { type?: string; qr_string?: string; payment_code?: string; bank?: string; display_name?: string };
  error?: { code?: string; message?: string } | string; message?: string;
};

const headers = (extra: Record<string, string> = {}) => ({ Authorization: `Bearer ${key()}`, Accept: 'application/json', ...extra });

/** Buat halaman bayar Fintar. `ref` = nomor tagihan unik per percobaan (dipakai sebagai external_id & Idempotency-Key). */
export async function createFintarCheckout(input: {
  ref: string; orderNumber: string; amount: number; returnUrl: string;
  /** Kode metode Fintar yang boleh dipakai (mis. ['qris']). Biaya ditanggung pembeli (fee_bearer customer). */
  methods: string[];
  /** YYYY-MM-DD (WIB). Wajib untuk pembayaran di atas Rp1.000.000 (sudah ditampilkan ke pembeli sebelum bayar). */
  deliveryDate?: string;
  items: { name: string; price: number; quantity: number; sku?: string }[];
  customer: { name: string; email: string; phone: string };
}) {
  const amount = Math.round(input.amount);
  // Baris pesanan harus pas dengan total (Fintar menolak kalau jumlahnya beda). Kalau tidak pas, pakai satu baris total.
  let items = input.items.filter(i => i.quantity > 0 && i.price >= 0).map(i => ({ ...i, name: i.name.slice(0, 120), price: Math.round(i.price) }));
  if (!items.length || items.reduce((a, i) => a + i.price * i.quantity, 0) !== amount) {
    items = [{ name: `Pesanan ${input.orderNumber}`, price: amount, quantity: 1 }];
  }
  const customer = {
    name: input.customer.name.slice(0, 100) || 'Pelanggan',
    ...(input.customer.email ? { email: input.customer.email } : {}),
    ...(input.customer.phone ? { phone: input.customer.phone } : {}),
  };
  const body = JSON.stringify({
    order_items: items,
    customer,
    external_id: input.ref,
    merchant_ref: input.ref.slice(0, 64),
    description: `BagusBag pesanan ${input.orderNumber}`.slice(0, 255),
    return_url: input.returnUrl,
    expires_in_minutes: FINTAR_PAYMENT_MINUTES,
    payment_methods: input.methods,
    ...(input.deliveryDate ? { delivery_date: input.deliveryDate, delivery_terms_shown: true } : {}),
    fee_bearer: 'customer',
  });
  const res = await fetch(`${API}/v1/transactions`, {
    method: 'POST', body, cache: 'no-store', signal: AbortSignal.timeout(15000),
    headers: headers({ 'Content-Type': 'application/json', 'Idempotency-Key': input.ref }),
  });
  const data = (await res.json().catch(() => ({}))) as FintarTx;
  const url = data.checkout_url;
  const ok = res.ok && typeof url === 'string' && /^https:\/\/([a-z0-9-]+\.)*fintar\.id\//i.test(url) && !!data.id;
  const exp = data.expires_at ? new Date(data.expires_at) : null;
  const expiresAt = exp && !Number.isNaN(exp.getTime()) ? exp : new Date(Date.now() + FINTAR_PAYMENT_MINUTES * 60000);
  const err = typeof data.error === 'string' ? data.error : data.error ? `${data.error.code}: ${data.error.message}` : data.message;
  return { ok, httpStatus: res.status, url: ok ? url! : null, id: data.id ?? null, expiresAt, amount: Number(data.amount) || amount, fee: Number(data.fee) || 0, payment: data.payment ?? null, errors: err ? [err] : [] };
}

const STATUS: Record<string, PaymentTxStatus> = { succeeded: 'paid', paid: 'paid', expired: 'expired', failed: 'failed', refunded: 'refunded' };

/** Status transaksi langsung dari Fintar (sumber kebenaran). `id` = payreq_... ; null = tidak bisa dihubungi. */
export async function getFintarStatus(id: string, ref: string): Promise<PaymentTx | null> {
  if (!/^[A-Za-z0-9_-]{4,80}$/.test(id)) return null;
  try {
    const res = await fetch(`${API}/v1/transactions/${encodeURIComponent(id)}`, { headers: headers(), cache: 'no-store', signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    const d = (await res.json()) as FintarTx;
    if (d.external_id !== ref) return null;
    const raw = String(d.status ?? '').toLowerCase();
    return { ref, status: STATUS[raw] ?? 'pending', rawStatus: `fintar:${raw}${d.livemode === false ? ':sandbox' : ''}`, // Biaya ditanggung pembeli: yang dicocokkan dengan total pesanan adalah net (yang diterima toko)
    amount: Number(d.fee_bearer === 'customer' ? d.net : d.amount), transactionId: d.id ?? id, payload: d };
  } catch { return null; }
}

/** Verifikasi header Fintar-Signature-V1: "t=<unix>,v1=<hex>[,v1=<hex>]", HMAC-SHA256 dari `${t}.${rawBody}`. */
export function verifyFintarWebhook(header: string | null, raw: string) {
  const secret = webhookSecret();
  if (!secret || !header || header.length > 600) return false;
  let t = '';
  const sigs: string[] = [];
  for (const part of header.split(',')) {
    const [k, v] = part.trim().split('=', 2);
    if (k === 't') t = v ?? '';
    else if (k === 'v1' && v) sigs.push(v);
  }
  if (!/^\d{9,11}$/.test(t) || !sigs.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const expected = createHmac('sha256', secret).update(`${t}.${raw}`, 'utf8').digest();
  return sigs.some(s => {
    if (!/^[0-9a-f]+$/i.test(s)) return false;
    const given = Buffer.from(s, 'hex');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

/** Nomor tagihan Fintar: ...-<percobaan>F[Q|V], mis. BB-123456-ABC123-2FQ. */
export const isFintarRef = (ref: string | null | undefined) => !!ref && /-\d+F[QV]?$/.test(ref);

/**
 * Terapkan status Fintar ke pesanan. Pembayaran SANDBOX (uang tidak sungguhan) yang lunas diberi catatan admin
 * supaya pesanan tes tidak ikut dikirim.
 */
export async function applyFintarStatus(
  db: import('@supabase/supabase-js').SupabaseClient,
  order: import('@/lib/payment-sync').PayableOrder,
  tx: PaymentTx,
  source: 'webhook' | 'poll',
) {
  const { applyPaymentStatus } = await import('@/lib/payment-sync');
  const r = await applyPaymentStatus(db, order, tx, source, Math.round(Number(order.total)));
  if (r.changed && tx.status === 'paid' && (tx.payload as { livemode?: boolean } | null)?.livemode === false) {
    const note = `${order.admin_note ?? ''} [TES SANDBOX FINTAR: bukan uang sungguhan, JANGAN DIKIRIM]`.trim();
    await db.from('orders').update({ admin_note: note }).eq('id', order.id);
  }
  return r;
}
