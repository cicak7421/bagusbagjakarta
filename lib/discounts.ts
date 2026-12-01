/**
 * Diskon bertingkat (grosir): makin banyak pcs, makin besar diskon.
 *
 * - Dihitung PER BARIS VARIAN (produk + warna + motif + ukuran yang sama).
 * - Tier global di Admin → Website (site_settings.qty_discounts).
 * - Tiap produk bisa: ikut global (qty_discounts = null), tanpa diskon ([]), atau tier khusus (array).
 * - Harga final dihitung ulang di database (create_order, supabase/qty-discounts.sql) dengan rumus yang sama:
 *     harga_diskon = round(harga × (100 − persen) / 100)
 */
export type DiscountTier = { min_qty: number; percent: number };

export const MAX_TIERS = 8;
export const MAX_PERCENT = 90;

/** Rapikan data tier dari DB/admin: angka valid, unik per min_qty, urut naik. */
export function normalizeTiers(raw: unknown): DiscountTier[] {
  if (!Array.isArray(raw)) return [];
  const map = new Map<number, number>();
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue;
    const o = r as Record<string, unknown>;
    const min = Math.floor(Number(o.min_qty));
    const pct = Math.round(Number(o.percent) * 10) / 10;
    if (!(min >= 1 && min <= 1_000_000) || !(pct > 0 && pct <= MAX_PERCENT)) continue;
    map.set(min, pct);
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).slice(0, MAX_TIERS).map(([min_qty, percent]) => ({ min_qty, percent }));
}

/** Tier yang berlaku untuk produk: null/undefined = ikut global, [] = tanpa diskon. */
export function tiersFor(productTiers: unknown, globalTiers: unknown): DiscountTier[] {
  return productTiers === null || productTiers === undefined ? normalizeTiers(globalTiers) : normalizeTiers(productTiers);
}

/** Persen diskon untuk jumlah tertentu (tier tertinggi yang terpenuhi). */
export function discountPercent(tiers: DiscountTier[], qty: number): number {
  let pct = 0;
  for (const t of tiers) if (qty >= t.min_qty && t.percent > pct) pct = t.percent;
  return pct;
}

/** Harga per pcs setelah diskon (pembulatan sama dengan database). */
export const discountedUnit = (unit: number, percent: number) => (percent > 0 ? Math.round((unit * (100 - percent)) / 100) : unit);

/** Tier berikutnya yang belum tercapai (untuk ajakan "tambah X pcs lagi, hemat Y%"). */
export function nextTier(tiers: DiscountTier[], qty: number): DiscountTier | null {
  const cur = discountPercent(tiers, qty);
  return tiers.find(t => t.min_qty > qty && t.percent > cur) ?? null;
}

/** Ringkasan untuk satu baris: harga awal, persen, harga diskon, total, hemat. */
export function lineDiscount(unit: number, qty: number, tiers: DiscountTier[]) {
  const percent = discountPercent(tiers, qty);
  const unitAfter = discountedUnit(unit, percent);
  return { percent, unitAfter, total: unitAfter * qty, saved: (unit - unitAfter) * qty };
}
