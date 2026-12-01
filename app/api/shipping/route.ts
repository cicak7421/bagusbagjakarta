import { NextResponse } from 'next/server';
import { noStore, sameOrigin } from '@/lib/session';
import { liveSearchReady, liveShippingReady, quoteShipping, searchDestinations } from '@/lib/shipping-server';

export const dynamic = 'force-dynamic';
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: noStore });

/** GET /api/shipping?q=kecamatan → daftar tujuan (hanya kalau API kurir aktif). */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get('q') ?? '';
  if (!liveSearchReady()) return json({ live: false, results: [] });
  try {
    return json({ live: liveShippingReady(), results: await searchDestinations(q) });
  } catch (e) {
    console.error('[ongkir] cari tujuan gagal:', (e as Error).message);
    return json({ live: true, results: [], error: 'Pencarian tujuan sedang gangguan. Pilih provinsi saja.' }, 502);
  }
}

/** POST /api/shipping { dest: {province, id?}, pcs } → pilihan ongkir. Hanya untuk tampilan; checkout menghitung ulang. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: 'Permintaan tidak valid.' }, 403);
  let body: { dest?: { province?: unknown; id?: unknown }; pcs?: unknown };
  try { body = await request.json(); } catch { return json({ error: 'Data tidak valid.' }, 400); }
  const pcs = Math.floor(Number(body.pcs));
  const province = typeof body.dest?.province === 'string' ? body.dest.province.slice(0, 60) : '';
  const id = typeof body.dest?.id === 'string' ? body.dest.id.slice(0, 12) : undefined;
  if (!(pcs > 0 && pcs <= 2_000_000) || !province) return json({ error: 'Pilih tujuan pengiriman.' }, 400);
  const quote = await quoteShipping({ province, id }, pcs);
  if (!quote) return json({ error: 'Tujuan belum didukung. Hubungi admin lewat WhatsApp.' }, 404);
  return json(quote);
}
