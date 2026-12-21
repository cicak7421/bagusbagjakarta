/**
 * Urutan produk di beranda (supabase/home-ranking.sql):
 *  1. Produk yang di-pin admin (site_settings.home_pins) selalu paling depan, urut sesuai pilihan admin.
 *  2. Sisanya diurutkan ulang tiap hari: skor = log(1 + popularitas) + acak harian (0..JITTER).
 *     Popularitas = berapa kali halaman produk dibuka 14 hari terakhir (yang baru lebih berat).
 *     Acak harian memakai tanggal WIB + id produk, jadi urutannya tetap sepanjang hari dan berganti besok.
 *     Tanpa data klik sama sekali, urutannya murni acak harian.
 */
export const MAX_PINS = 24;
/** Seberapa besar acak harian dibanding klik. 1,2 ≈ produk dengan ±2 kali dilihat masih bisa tersalip produk baru. */
const JITTER = 1.2;

/** Tanggal hari ini di WIB (YYYY-MM-DD). */
export const dayKeyWIB = (d = new Date()) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);

/** Angka 0..1 yang tetap untuk teks yang sama (FNV-1a). */
function hash01(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

/** Rapikan daftar pin dari DB/admin: hanya teks id, unik, maksimal MAX_PINS. */
export function normalizePins(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((x): x is string => typeof x === 'string' && /^[0-9a-f-]{8,40}$/i.test(x)))].slice(0, MAX_PINS);
}

export function rankProducts<T extends { id: string }>(items: T[], pins: string[], popularity: Map<string, number>, day = dayKeyWIB()): T[] {
  const pinAt = new Map(pins.map((id, i) => [id, i]));
  const pinned = items.filter(p => pinAt.has(p.id)).sort((a, b) => pinAt.get(a.id)! - pinAt.get(b.id)!);
  const rest = items
    .filter(p => !pinAt.has(p.id))
    .map(p => ({ p, s: Math.log1p(Math.max(0, popularity.get(p.id) ?? 0)) + hash01(`${p.id}|${day}`) * JITTER }))
    .sort((a, b) => b.s - a.s)
    .map(x => x.p);
  return [...pinned, ...rest];
}
