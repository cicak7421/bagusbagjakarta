import type { Product } from '@/lib/types';
import { normalizeTiers } from '@/lib/discounts';
import { safeUrl, slugify, toInt } from '@/lib/safe';
import { normalizeImages, normalizeOptions, normalizeSizes } from '@/lib/variants';

/** Bentuk baris produk yang dikirim ke database (dibersihkan & dinormalkan). Dipakai panel produk & Mass update. */
export function toRow(p: Product) {
  // tiers_effective hanya untuk tampilan (diisi getData), bukan kolom database
  const { tiers_effective: _t, ...rest } = p; void _t;
  const slug = slugify(p.slug || `${p.name}${p.sku ? `-${p.sku}` : ''}`);
  return {
    ...rest, slug, name: p.name.trim(),
    price: Math.max(0, Number(p.price) || 0), stock_qty: toInt(p.stock_qty), min_order: toInt(p.min_order, 1),
    image_url: safeUrl(p.image_url), colors: normalizeOptions(p.colors), motifs: normalizeOptions(p.motifs), sizes: normalizeSizes(p.sizes),
    updated_at: new Date().toISOString(), sku: p.sku?.trim() ? p.sku.trim().toUpperCase().slice(0, 24) : null, images: normalizeImages(p.images),
    ...(p.qty_discounts === undefined ? {} : { qty_discounts: p.qty_discounts === null ? null : normalizeTiers(p.qty_discounts) }),
  };
}
