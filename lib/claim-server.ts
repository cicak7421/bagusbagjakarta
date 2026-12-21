import { createPublicClient } from '@/lib/supabase/public';

/** Info halaman klaim QR (fungsi database voucher_claim_open di supabase/voucher-claim.sql). */
export type ClaimState = 'ok' | 'inactive' | 'not_started' | 'expired' | 'quota' | 'unavailable';
export type ClaimPage = {
  code: string;
  kind: 'percent' | 'free_item';
  percent: number;
  min_subtotal: number;
  starts_at: string | null;
  ends_at: string | null;
  state: ClaimState;
  title: string;
  wa_text: string;
  item: { name: string; slug: string; image_url: string; qty: number; variant: string } | null;
};

/** Buka halaman klaim (menambah hitungan scan). null = kode tidak ada / bukan kode klaim. */
export async function openClaim(code: string): Promise<ClaimPage | null> {
  const db = createPublicClient();
  if (!db) return null;
  const { data, error } = await db.rpc('voucher_claim_open', { p_code: code });
  if (error) { console.error('[klaim] gagal', error.message); return null; }
  if (!data || typeof data !== 'object') return null;
  const o = data as Record<string, unknown>;
  const it = o.item && typeof o.item === 'object' ? (o.item as Record<string, unknown>) : null;
  const s = (v: unknown) => (typeof v === 'string' ? v : '');
  return {
    code: s(o.code), kind: o.kind === 'percent' ? 'percent' : 'free_item', percent: Number(o.percent) || 0,
    min_subtotal: Number(o.min_subtotal) || 0, starts_at: s(o.starts_at) || null, ends_at: s(o.ends_at) || null,
    state: (['ok', 'inactive', 'not_started', 'expired', 'quota', 'unavailable'].includes(s(o.state)) ? s(o.state) : 'inactive') as ClaimState,
    title: s(o.title), wa_text: s(o.wa_text),
    item: it ? {
      name: s(it.name), slug: s(it.slug), image_url: s(it.image_url), qty: Number(it.qty) || 1,
      variant: [s(it.size), s(it.color), it.motif ? `Motif ${s(it.motif)}` : ''].filter(Boolean).join(' · '),
    } : null,
  };
}
