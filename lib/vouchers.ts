/**
 * Kode voucher (supabase/vouchers.sql). Dibuat admin di Admin → Voucher, dipakai pembeli di checkout.
 *  - percent   : diskon X% dari harga barang (setelah diskon grosir), dilebur ke harga per pcs. Ongkir tidak didiskon.
 *  - free_item : bonus produk tertentu (varian + jumlah) seharga Rp 0, stoknya ikut berkurang.
 * Pratinjau di browser hanya perkiraan; angka final dihitung ulang database saat pesanan dibuat.
 */
export type VoucherKind = 'percent' | 'free_item';

export type Voucher = {
  id: string;
  code: string;
  kind: VoucherKind;
  percent: number;
  product_id: string | null;
  color_name: string | null;
  motif_name: string | null;
  size_name: string | null;
  free_qty: number;
  min_subtotal: number;
  starts_at: string | null;
  ends_at: string | null;
  max_uses: number | null;
  max_per_user: number | null;
  is_active: boolean;
  note: string;
  /** Halaman klaim publik /klaim/KODE untuk QR (supabase/voucher-claim.sql) */
  claim_page?: boolean;
  claim_title?: string;
  claim_wa_text?: string;
  scan_count?: number;
  created_at?: string;
};

/** Info yang aman ditampilkan ke pembeli (hasil fungsi database voucher_info). */
export type VoucherInfo = {
  code: string;
  kind: VoucherKind;
  percent: number;
  min_subtotal: number;
  ends_at: string | null;
  item: { name: string; slug: string; image_url: string; qty: number; color: string | null; motif: string | null; size: string | null } | null;
};

export const VOUCHER_CODE_RE = /^[A-Z0-9_-]{3,32}$/;
export const cleanVoucherCode = (v: unknown) => (typeof v === 'string' ? v.trim().toUpperCase().replace(/\s+/g, '').slice(0, 32) : '');

/** Harga per pcs setelah voucher persen (pembulatan sama dengan database _apply_voucher). */
export const voucherUnit = (unit: number, percent: number) => (percent > 0 ? Math.round((unit * (100 - percent)) / 100) : unit);

/** Perkiraan potongan voucher persen untuk baris keranjang ({unitAfter: harga per pcs setelah diskon grosir, qty}). */
export function voucherDiscount(lines: { unit: number; qty: number }[], percent: number) {
  return lines.reduce((a, l) => a + (l.unit - voucherUnit(l.unit, percent)) * l.qty, 0);
}

export function normalizeVoucherInfo(raw: unknown): VoucherInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.code !== 'string' || (o.kind !== 'percent' && o.kind !== 'free_item')) return null;
  const it = o.item && typeof o.item === 'object' ? (o.item as Record<string, unknown>) : null;
  const s = (v: unknown) => (typeof v === 'string' && v ? v : null);
  return {
    code: o.code, kind: o.kind, percent: Number(o.percent) || 0, min_subtotal: Number(o.min_subtotal) || 0, ends_at: s(o.ends_at),
    item: it ? { name: String(it.name ?? ''), slug: String(it.slug ?? ''), image_url: String(it.image_url ?? ''), qty: Number(it.qty) || 1, color: s(it.color), motif: s(it.motif), size: s(it.size) } : null,
  };
}

export const voucherItemLabel = (it: NonNullable<VoucherInfo['item']>) =>
  [it.size, it.color, it.motif ? `Motif ${it.motif}` : ''].filter(Boolean).join(' · ');
