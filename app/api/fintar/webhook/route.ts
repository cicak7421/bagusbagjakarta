import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { applyFintarStatus, fintarConfigured, getFintarStatus, isFintarRef, verifyFintarWebhook } from '@/lib/fintar';
import { noStore } from '@/lib/session';

export const dynamic = 'force-dynamic';
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: noStore });

/**
 * Webhook Fintar. Pasang di dashboard Fintar → Developer → Webhook (sandbox & live terpisah):
 *   https://DOMAIN-KAMU/api/fintar/webhook   lalu salin signing secret ke env FINTAR_WEBHOOK_SECRET.
 * 1. Signature Fintar-Signature-V1 harus valid (pengirim palsu ditolak).
 * 2. Status diambil ulang dari API Fintar (GET /v1/transactions/:id), isi webhook tidak dipercaya begitu saja.
 * 3. Nominal harus sama dengan total pesanan. Idempotent (Fintar bisa mengirim ulang).
 */
export async function POST(request: Request) {
  const admin = createAdminClient();
  if (!admin || !fintarConfigured()) return reply({ error: 'not-configured' }, 503);
  const raw = await request.text();
  if (raw.length > 50_000) return reply({ error: 'too-large' }, 413);
  if (!verifyFintarWebhook(request.headers.get('fintar-signature-v1'), raw)) return reply({ error: 'invalid-signature' }, 401);

  let ev: { type?: string; data?: { payment_request_id?: string; external_id?: string | null } };
  try { ev = JSON.parse(raw); } catch { return reply({ error: 'bad-json' }, 400); }
  const ref = ev.data?.external_id ?? '';
  const id = ev.data?.payment_request_id ?? '';
  if (!isFintarRef(ref) || !id) return reply({ ok: true, ignored: 'not-ours' });

  const { data: o, error } = await admin.from('orders').select('id,status,payment_status,payment_ref,total,admin_note').eq('payment_ref', ref).maybeSingle();
  if (error) return reply({ error: 'db' }, 500);
  if (!o) return reply({ ok: true, ignored: 'unknown-order' });

  const tx = await getFintarStatus(id, ref);
  if (!tx) return reply({ error: 'status-unavailable' }, 502); // Fintar akan mengirim ulang
  try {
    const r = await applyFintarStatus(admin, o, tx, 'webhook');
    return reply({ ok: true, result: r.reason });
  } catch (e) {
    console.error('[fintar] webhook error', ref, e instanceof Error ? e.message : e);
    return reply({ error: 'db' }, 500);
  }
}
