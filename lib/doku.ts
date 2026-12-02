import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { PaymentTx, PaymentTxStatus } from '@/lib/payment-sync';

/**
 * DOKU Checkout (halaman bayar DOKU: QRIS, Virtual Account, e-wallet, kartu, paylater, dll.) — HANYA dijalankan di server.
 * Dokumentasi: https://developers.doku.com/accept-payments/doku-checkout
 *
 * Env (tanpa awalan NEXT_PUBLIC_, isi di panel hosting: Hostinger hPanel → Node.js app → Environment variables):
 *   DOKU_CLIENT_ID       Client ID dari DOKU Back Office (Integration → API Keys)
 *   DOKU_SECRET_KEY      Secret Key dari DOKU Back Office (Integration → API Keys)
 *   DOKU_IS_PRODUCTION   "true" untuk produksi (api.doku.com). Kosong/"false" = sandbox (api-sandbox.doku.com).
 *
 * Notification URL yang dipasang di DOKU Back Office: https://DOMAIN-KAMU/api/doku/notification
 *
 * Aturan aman yang dipegang kode ini:
 *   1. Nominal tagihan selalu diambil dari database, bukan dari browser.
 *   2. Secret Key tidak pernah dikirim ke browser.
 *   3. Status lunas hanya dari notifikasi yang signature-nya valid, lalu dicek ulang ke API Check Status DOKU.
 */
const clientId = () => process.env.DOKU_CLIENT_ID?.trim() || '';
const secretKey = () => process.env.DOKU_SECRET_KEY?.trim() || '';

export const dokuConfigured = () => clientId().length > 0 && secretKey().length > 0;
export const dokuIsProduction = () => process.env.DOKU_IS_PRODUCTION === 'true';
const baseUrl = () => (dokuIsProduction() ? 'https://api.doku.com' : 'https://api-sandbox.doku.com');

/** Path webhook. Harus sama persis dengan path Notification URL di DOKU Back Office (dipakai untuk verifikasi signature). */
export const DOKU_NOTIFICATION_PATH = '/api/doku/notification';
/** Lama halaman bayar DOKU berlaku (menit). */
export const DOKU_PAYMENT_MINUTES = 60;

const sha256b64 = (s: string) => createHash('sha256').update(s, 'utf8').digest('base64');
/** ISO8601 UTC tanpa milidetik, mis. 2026-12-02T03:15:00Z */
const timestamp = (d = new Date()) => d.toISOString().replace(/\.\d{3}Z$/, 'Z');

/**
 * Signature DOKU (non-SNAP): HMAC-SHA256 base64 dari komponen
 * "Client-Id:..\nRequest-Id:..\nRequest-Timestamp:..\nRequest-Target:..[\nDigest:..]" (Digest hanya untuk request ber-body).
 */
function signature(parts: { clientId: string; requestId: string; timestamp: string; target: string; body?: string }) {
  const lines = [`Client-Id:${parts.clientId}`, `Request-Id:${parts.requestId}`, `Request-Timestamp:${parts.timestamp}`, `Request-Target:${parts.target}`];
  if (parts.body !== undefined) lines.push(`Digest:${sha256b64(parts.body)}`);
  return createHmac('sha256', secretKey()).update(lines.join('\n'), 'utf8').digest('base64');
}

function signedHeaders(target: string, body?: string) {
  const requestId = randomUUID();
  const ts = timestamp();
  const headers: Record<string, string> = {
    'Client-Id': clientId(),
    'Request-Id': requestId,
    'Request-Timestamp': ts,
    Signature: `HMACSHA256=${signature({ clientId: clientId(), requestId, timestamp: ts, target, body })}`,
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return headers;
}

/** Nomor HP ke format DOKU: 62xxxxxxxxxx (maks. 16 digit). */
const dokuPhone = (s: string) => {
  const d = (s || '').replace(/\D/g, '');
  return (d.startsWith('0') ? `62${d.slice(1)}` : d.startsWith('8') ? `62${d}` : d).slice(0, 16);
};

/** "yyyyMMddHHmmss" (WIB, UTC+7) → Date */
function parseDokuDate(s: unknown): Date | null {
  const m = typeof s === 'string' ? s.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/) : null;
  if (!m) return null;
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+07:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

type CheckoutResponse = {
  message?: string[];
  error_messages?: string[];
  error?: { code?: string; message?: string };
  response?: { order?: { invoice_number?: string; amount?: string | number }; payment?: { url?: string; token_id?: string; expired_date?: string } };
};

/** Buat halaman bayar DOKU Checkout. `invoice` harus unik per percobaan bayar (maks. 30 karakter, aman untuk kartu kredit). */
export async function createCheckout(input: {
  invoice: string; amount: number; returnUrl: string;
  customer: { id?: string; name: string; email: string; phone: string };
  /** Batasi metode di halaman DOKU (kode payment_method_types). Kosong = semua yang aktif. */
  methods?: string[];
}) {
  const target = '/checkout/v1/payment';
  const amount = Math.round(input.amount);
  const body = JSON.stringify({
    order: {
      amount,
      invoice_number: input.invoice,
      currency: 'IDR',
      callback_url: input.returnUrl,
      callback_url_result: input.returnUrl,
      auto_redirect: true,
    },
    payment: { payment_due_date: DOKU_PAYMENT_MINUTES, ...(input.methods?.length ? { payment_method_types: input.methods } : {}) },
    customer: {
      ...(input.customer.id ? { id: input.customer.id.slice(0, 50) } : {}),
      name: input.customer.name.slice(0, 50),
      ...(input.customer.email ? { email: input.customer.email.slice(0, 128) } : {}),
      ...(input.customer.phone ? { phone: dokuPhone(input.customer.phone) } : {}),
      country: 'ID',
    },
  });
  const res = await fetch(`${baseUrl()}${target}`, { method: 'POST', headers: signedHeaders(target, body), body, cache: 'no-store', signal: AbortSignal.timeout(15000) });
  const data = (await res.json().catch(() => ({}))) as CheckoutResponse;
  const url = data.response?.payment?.url;
  const ok = res.ok && typeof url === 'string' && /^https:\/\/([a-z0-9-]+\.)*doku\.com\//i.test(url);
  const expiresAt = parseDokuDate(data.response?.payment?.expired_date) ?? new Date(Date.now() + DOKU_PAYMENT_MINUTES * 60000);
  return { ok, httpStatus: res.status, url: ok ? url! : null, tokenId: data.response?.payment?.token_id ?? null, expiresAt, errors: data.error_messages ?? (data.error ? [`${data.error.code}: ${data.error.message}`] : data.message ?? []) };
}

/** Isi notifikasi / Check Status DOKU yang dipakai (field lain diabaikan). */
export type DokuPayload = {
  order?: { invoice_number?: string; amount?: string | number };
  transaction?: { status?: string; date?: string; original_request_id?: string };
  channel?: { id?: string };
  service?: { id?: string };
};

/** Ubah status DOKU ke status pembayaran pesanan. */
export function toPaymentTx(p: DokuPayload): PaymentTx | null {
  const ref = p.order?.invoice_number;
  const raw = String(p.transaction?.status ?? '').toUpperCase();
  if (!ref || !raw) return null;
  // FAILED di DOKU Checkout bukan status akhir (customer masih bisa coba metode lain di halaman yang sama) → tetap menunggu.
  const map: Record<string, PaymentTxStatus> = { SUCCESS: 'paid', EXPIRED: 'expired', REFUNDED: 'refunded' };
  return {
    ref,
    status: map[raw] ?? 'pending',
    rawStatus: raw,
    amount: Number(p.order?.amount),
    transactionId: p.transaction?.original_request_id ?? null,
    channel: p.channel?.id ?? p.service?.id ?? null,
    payload: p,
  };
}

/** Status transaksi langsung dari DOKU (sumber kebenaran). null = tidak bisa dihubungi / belum ada transaksi. */
export async function getDokuStatus(invoice: string): Promise<PaymentTx | null> {
  const target = `/orders/v1/status/${encodeURIComponent(invoice)}`;
  try {
    const res = await fetch(`${baseUrl()}${target}`, { headers: signedHeaders(target), cache: 'no-store', signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    const tx = toPaymentTx((await res.json()) as DokuPayload);
    return tx && tx.ref === invoice ? tx : null;
  } catch { return null; }
}

/** Verifikasi signature notifikasi DOKU. `body` = teks mentah request (sebelum di-parse). */
export function verifyNotification(headers: Headers, body: string) {
  const cid = headers.get('client-id') ?? '';
  const rid = headers.get('request-id') ?? '';
  const ts = headers.get('request-timestamp') ?? '';
  const sig = headers.get('signature') ?? '';
  if (!cid || !rid || !ts || !sig.startsWith('HMACSHA256=') || rid.length > 128 || ts.length > 40) return false;
  const a = Buffer.from(clientId());
  const b = Buffer.from(cid);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  const expected = Buffer.from(signature({ clientId: cid, requestId: rid, timestamp: ts, target: DOKU_NOTIFICATION_PATH, body }), 'base64');
  const given = Buffer.from(sig.slice('HMACSHA256='.length), 'base64');
  return given.length === expected.length && timingSafeEqual(given, expected);
}
