import { billableKg, DEFAULT_SHIP_SETTINGS, filterCouriers, matchProvince, normalizeShipSettings, tableQuote, weightGrams, type ShipDestination, type ShipOption, type ShipQuote, type ShipSettings } from '@/lib/shipping';
import { createPublicClient } from '@/lib/supabase/public';

/**
 * Ongkir — bagian KHUSUS SERVER (memakai API key).
 *
 * Tarif kurir langsung lewat RajaOngkir (Komerce). Isi di server/hosting:
 *   RAJAONGKIR_API_KEY    = API key "Shipping Cost" dari https://collaborator.komerce.id
 *   RAJAONGKIR_ORIGIN_ID  = id kecamatan/kelurahan gudang (cari lewat /api/shipping?q=nama-kecamatan setelah key diisi)
 *   RAJAONGKIR_COURIERS   = (opsional) daftar kurir, default "jne:jnt:sicepat:anteraja:pos:tiki"
 * Tanpa env ini, ongkir dihitung dari tabel provinsi di lib/shipping.ts.
 */
const BASE = (process.env.RAJAONGKIR_BASE_URL || 'https://rajaongkir.komerce.id/api/v1').replace(/\/$/, '');
const KEY = process.env.RAJAONGKIR_API_KEY?.trim() || '';
const ORIGIN = process.env.RAJAONGKIR_ORIGIN_ID?.trim() || '';
const COURIERS = process.env.RAJAONGKIR_COURIERS?.trim() || 'jne:jnt:sicepat:anteraja:pos:tiki';

export const liveShippingReady = () => !!KEY && !!ORIGIN;
/** Pencarian tujuan cukup butuh API key (dipakai juga untuk mencari id gudang sebelum RAJAONGKIR_ORIGIN_ID diisi). */
export const liveSearchReady = () => !!KEY;

/* Cache kecil di memori proses: hemat kuota API & cepat untuk tujuan yang sama. */
type Entry<T> = { at: number; v: T };
const cache = new Map<string, Entry<unknown>>();
const TTL = 6 * 60 * 60 * 1000;
function cached<T>(key: string): T | undefined {
  const e = cache.get(key);
  if (!e) return undefined;
  if (Date.now() - e.at > TTL) { cache.delete(key); return undefined; }
  return e.v as T;
}
function remember<T>(key: string, v: T) {
  if (cache.size > 2000) cache.delete(cache.keys().next().value as string);
  cache.set(key, { at: Date.now(), v });
}

async function call(path: string, init: RequestInit = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { key: KEY, Accept: 'application/json', ...(init.headers || {}) },
    signal: AbortSignal.timeout(8000),
    cache: 'no-store',
  });
  if (!res.ok) {
    // Pesan error dari RajaOngkir (meta.message) ikut dicatat supaya penyebabnya terlihat di log server
    const body = await res.text().catch(() => '');
    throw new Error(`rajaongkir ${res.status} ${path.split('?')[0]}: ${body.slice(0, 300)}`);
  }
  return (await res.json()) as { data?: unknown };
}

export type DestinationHit = { id: string; label: string; province: string };

/** Cari kecamatan/kelurahan tujuan (hanya saat API aktif). */
export async function searchDestinations(q: string): Promise<DestinationHit[]> {
  const term = q.trim().slice(0, 60);
  if (!liveSearchReady() || term.length < 3) return [];
  const ck = `d:${term.toLowerCase()}`;
  const hit = cached<DestinationHit[]>(ck);
  if (hit) return hit;
  const json = await call(`/destination/domestic-destination?search=${encodeURIComponent(term)}&limit=10`);
  const rows = Array.isArray(json.data) ? (json.data as Record<string, unknown>[]) : [];
  const out = rows
    .map(r => ({ id: String(r.id ?? ''), label: String(r.label ?? ''), province: matchProvince(String(r.province_name ?? '')) ?? String(r.province_name ?? '') }))
    .filter(r => r.id && r.label);
  remember(ck, out);
  return out;
}

async function liveOptions(destId: string, grams: number): Promise<ShipOption[]> {
  const ck = `c:${destId}:${grams}`;
  const hit = cached<ShipOption[]>(ck);
  if (hit) return hit;
  const body = new URLSearchParams({ origin: ORIGIN, destination: destId, weight: String(Math.max(1, grams)), courier: COURIERS, price: 'lowest' });
  const json = await call('/calculate/domestic-cost', { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
  const rows = Array.isArray(json.data) ? (json.data as Record<string, unknown>[]) : [];
  const seen = new Set<string>();
  const out: ShipOption[] = [];
  for (const r of rows) {
    const cost = Math.round(Number(r.cost));
    const code = String(r.code ?? '').toLowerCase();
    const service = String(r.service ?? '').trim();
    if (!(cost > 0) || !code || !service) continue;
    const id = `${code}:${service}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const courier = code === 'jnt' ? 'J&T' : code === 'sicepat' ? 'SiCepat' : code === 'anteraja' ? 'AnterAja' : code.toUpperCase();
    const etd = String(r.etd ?? '').replace(/days?/i, 'hari').replace(/\s+/g, ' ').trim() || '-';
    out.push({ id, courier, service, label: `${courier} ${service}${r.description ? ` · ${String(r.description)}` : ''}`, cost, etd });
  }
  out.sort((a, b) => a.cost - b.cost);
  const top = out.slice(0, 8);
  remember(ck, top);
  return top;
}

/**
 * Hitung pilihan ongkir untuk sebuah tujuan dan jumlah pcs.
 * Memakai API kurir kalau tersedia, dan otomatis jatuh ke tabel provinsi kalau API gagal.
 */
export async function quoteShipping(dest: ShipDestination, pcs: number, settings?: ShipSettings): Promise<ShipQuote | null> {
  const grams = weightGrams(pcs);
  const s = settings ?? await getShipSettings();
  if (liveShippingReady() && dest.id && /^\d{1,10}$/.test(dest.id)) {
    try {
      const options = filterCouriers(await liveOptions(dest.id, grams), s);
      if (options.length) return { source: 'live', grams, kg: billableKg(grams), options };
    } catch (e) {
      console.error('[ongkir] API kurir gagal, pakai tabel provinsi:', (e as Error).message);
    }
  }
  const province = matchProvince(dest.province);
  return province ? tableQuote(province, pcs) : null;
}

/* ---------- Pengaturan pengiriman dari admin ---------- */
let shipCache: { at: number; v: ShipSettings } | null = null;
/** Baca site_settings.shipping_settings (cache 30 detik). Kolom belum ada / DB gangguan → bawaan (semua kurir aktif, tanpa ambil di tempat). */
export async function getShipSettings(): Promise<ShipSettings> {
  if (shipCache && Date.now() - shipCache.at < 30_000) return shipCache.v;
  let v = DEFAULT_SHIP_SETTINGS;
  try {
    const db = createPublicClient();
    if (db) {
      const { data, error } = await db.from('site_settings').select('shipping_settings').limit(1).maybeSingle();
      if (!error && data) v = normalizeShipSettings((data as { shipping_settings?: unknown }).shipping_settings);
    }
  } catch { /* pakai bawaan */ }
  shipCache = { at: Date.now(), v };
  return v;
}
