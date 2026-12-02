import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { dokuConfigured, getDokuStatus, toPaymentTx, verifyNotification, type DokuPayload } from '@/lib/doku';
import { applyPaymentStatus } from '@/lib/payment-sync';
import { expectedPaid } from '@/lib/fees';
import { noStore } from '@/lib/session';

export const dynamic = 'force-dynamic';
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: noStore });

/**
 * Webhook notifikasi pembayaran dari DOKU.
 * Pasang URL ini di DOKU Back Office (Settings → Payment Settings / Notification URL untuk DOKU Checkout):
 *   https://DOMAIN-KAMU/api/doku/notification
 *
 * Urutan pengamanan:
 *  1. Client-Id harus milik kita dan Signature HMAC-SHA256 harus cocok dengan Secret Key (pengirim palsu ditolak).
 *  2. Status diambil ulang langsung dari API Check Status DOKU (isi notifikasi tidak dipercaya begitu saja).
 *  3. Nominal harus sama dengan total pesanan di database.
 *  4. Idempotent: notifikasi ganda tidak mengubah apa-apa.
 * DOKU mengirim ulang kalau jawaban bukan 2xx, jadi error database dijawab 500 supaya dicoba lagi.
 */
export async function POST(request: Request) {
  const admin = createAdminClient();
  if (!admin || !dokuConfigured()) return reply({ error: 'not-configured' }, 503);

  const raw = await request.text();
  if (raw.length > 50_000) return reply({ error: 'too-large' }, 413);
  if (!verifyNotification(request.headers, raw)) {
    // Format lain (mis. notifikasi SNAP dengan tanda tangan asimetris) tidak bisa kita verifikasi.
    // Isinya TIDAK dipercaya: kalau menyebut nomor tagihan kita yang masih menunggu, status ditanyakan langsung ke DOKU.
    const synced = await syncMentionedRefs(admin, raw);
    return reply({ error: 'invalid-signature', synced }, 401);
  }

  let n: DokuPayload;
  try { n = JSON.parse(raw); } catch { return reply({ error: 'bad-json' }, 400); }
  const notified = toPaymentTx(n);
  if (!notified) return reply({ ok: true, ignored: 'no-status' });

  const { data: o, error } = await admin.from('orders').select('id,status,payment_status,payment_ref,total,admin_note').eq('payment_ref', notified.ref).maybeSingle();
  if (error) return reply({ error: 'db' }, 500);
  if (!o) return reply({ ok: true, ignored: 'unknown-order' }); // mis. notifikasi uji dari Back Office / tagihan lama

  // Sumber kebenaran: status terbaru dari DOKU. Kalau API-nya tidak terjangkau, pakai isi notifikasi yang signature-nya sudah valid.
  const live = await getDokuStatus(notified.ref);
  const tx = live && live.status !== 'pending' ? live : notified;
  try {
    const r = await applyPaymentStatus(admin, o, tx, 'webhook', expectedPaid(o.payment_ref, Number(o.total)));
    return reply({ ok: true, result: r.reason });
  } catch (e) {
    console.error('[doku] webhook error', notified.ref, e instanceof Error ? e.message : e);
    return reply({ error: 'db' }, 500);
  }
}

/** Nomor tagihan kita: NOMOR-PESANAN-PERCOBAAN[+kode metode], mis. BB-123456-ABC123-2V */
const REF_RE = /\b(?:TJE|BB)-\d{6}-[A-Z0-9]{6}-\d{1,2}[QVM]?\b/g;

/** Cari nomor tagihan di body yang belum terverifikasi, lalu sinkronkan statusnya dari API Check Status DOKU (maks. 2). */
async function syncMentionedRefs(admin: NonNullable<ReturnType<typeof createAdminClient>>, raw: string) {
  const refs = [...new Set(raw.match(REF_RE) ?? [])].slice(0, 2);
  let n = 0;
  for (const ref of refs) {
    const { data: o } = await admin.from('orders').select('id,status,payment_status,payment_ref,total,admin_note').eq('payment_ref', ref).eq('payment_status', 'pending').maybeSingle();
    if (!o) continue;
    const tx = await getDokuStatus(ref);
    if (!tx) continue;
    try { if ((await applyPaymentStatus(admin, o, tx, 'webhook', expectedPaid(o.payment_ref, Number(o.total)))).changed) n++; }
    catch (e) { console.error('[doku] sync error', ref, e instanceof Error ? e.message : e); }
  }
  return n;
}
