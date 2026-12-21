import type { Product } from '@/lib/types';
import { productSoldOut, startingPrice } from '@/lib/variants';
import { safeUrl } from '@/lib/safe';
import { discountPercent, discountedUnit } from '@/lib/discounts';

/** Data ringkas satu produk untuk kartu katalog (ringan dikirim ke browser). */
export type CardProduct = {
  id: string;
  sku: string;
  name: string;
  slug: string;
  category: Product['category'];
  image: string;
  image2: string;
  price: number;
  /** Diskon grosir (%) yang sudah berlaku di jumlah minimum order; 0 = tidak ada. */
  deal: number;
  /** Harga mulai setelah diskon grosir di jumlah minimum order (= price kalau deal 0). */
  dealPrice: number;
  /** Diskon grosir terbesar (tier tertinggi), untuk label "s/d X%". */
  maxDeal: number;
  from: boolean;
  sizes: number;
  size: string;
  stock: number;
  soldOut: boolean;
  moq: number;
  theme: string;
  order: number;
  /** Warna untuk titik pilihan di kartu (maks 6): foto kartu berganti saat dipilih. */
  colors: { name: string; hex: string; image: string }[];
};

/** Tema motif, ditebak dari nama produk. Urutan menentukan prioritas kalau cocok lebih dari satu. */
export const THEMES: { key: string; label: string; match: RegExp }[] = [
  { key: 'polos', label: 'Polos', match: /\b(polos|gradasi|metalik)\b/i },
  { key: 'bunga', label: 'Bunga', match: /\b(floral|flower|bunga|mawar|lily|tulip|flamingo|forest|fuji|lukisan)\b/i },
  { key: 'batik', label: 'Batik & Etnik', match: /\b(batik|etnik|mandala|geometri|houndstooth|monogram|leopard|kotak|garis|classic)\b/i },
  { key: 'karakter', label: 'Karakter & Lucu', match: /\b(karakter|bear|beruang|unicorn|dino|capy|capybara|girl|kelinci|animal|smile|cherry|happy everyday|satchel|love|beach)\b/i },
  { key: 'ulangtahun', label: 'Ulang Tahun', match: /\b(birthday|hologram)\b/i },
  { key: 'musiman', label: 'Natal, Imlek, Lebaran', match: /\b(christmas|imlek|idul fitri|kucing hoki)\b/i },
  { key: 'marble', label: 'Marble & Premium', match: /\b(marble|tide|rich|nice|pita|kraft)\b/i },
];
export const themeOf = (name: string) => THEMES.find(t => t.match.test(name))?.key ?? 'lainnya';

export function toCard(p: Product): CardProduct {
  const sizes = p.sizes ?? [];
  const prices = sizes.map(s => s.price || p.price).filter(n => n > 0);
  const tiers = p.tiers_effective ?? [];
  const base = startingPrice(p);
  const deal = base > 0 ? discountPercent(tiers, p.min_order) : 0;
  const extra = (p.images ?? []).map(u => safeUrl(u)).filter(Boolean);
  return {
    id: p.id, sku: p.sku ?? '', name: p.name, slug: p.slug, category: p.category,
    image: safeUrl(p.image_url), image2: extra[0] ?? '',
    price: base, deal, dealPrice: discountedUnit(base, deal), maxDeal: base > 0 ? tiers.reduce((m, t) => Math.max(m, t.percent), 0) : 0, from: prices.length > 1 && Math.min(...prices) < Math.max(...prices),
    sizes: sizes.length, size: p.size,
    stock: sizes.length ? Math.max(...sizes.map(s => s.stock_qty ?? p.stock_qty)) : p.stock_qty,
    soldOut: productSoldOut(p), moq: p.min_order, theme: themeOf(p.name), order: p.sort_order,
    colors: p.colors.slice(0, 6).map(c => ({ name: c.name, hex: /^#[0-9a-f]{3,8}$/i.test(c.hex ?? "") ? c.hex! : "#cccccc", image: safeUrl(c.image_url) })),
  };
}

/** Produk tanpa harga = "tanya harga": tidak bisa checkout, diarahkan ke WhatsApp. */
export const isInquiry = (p: { price: number }) => !(p.price > 0);

/** Prices below this are treated as test/unfinished products and skipped for summary numbers (starting price, minimum order). */
export const MIN_REAL_PRICE = 500;

/**
 * Smallest minimum order in the catalog, read from each product's "Minimal order" field in the admin panel.
 * Every piece of site copy that mentions the minimum order uses this number, so changing it in admin updates all text.
 */
export function catalogMoq(products: Product[]): number | undefined {
  const moqs = products.map(toCard).filter(c => c.price >= MIN_REAL_PRICE && c.moq > 0).map(c => c.moq);
  return moqs.length ? Math.min(...moqs) : undefined;
}
