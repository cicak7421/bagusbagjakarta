import type { SiteSettings } from '@/lib/types';
import { safeUrl } from '@/lib/safe';
import { normalizeNavUrl } from '@/lib/nav';

/* ===================================================================
 * Konten section "Cara Pesan", "Custom", dan "FAQ" yang bisa diedit di admin.
 * Disimpan di kolom `site_settings.page_sections` (jsonb). Semua data dari DB
 * dianggap tidak tepercaya → dirapikan lewat normalize*() sebelum dirender.
 * =================================================================== */

export type ImgPos = 'top' | 'bottom' | 'left' | 'right';
export type ImgSize = 'sm' | 'md' | 'lg' | 'full';
export type ImgRatio = 'auto' | '1:1' | '4:3' | '16:9' | '3:4';
export type ImgFit = 'cover' | 'contain';

/** Foto + cara menempatkannya. Dipakai di section, kartu, langkah, dan item FAQ. */
export type SectionImage = { url: string; alt: string; pos: ImgPos; size: ImgSize; ratio: ImgRatio; fit: ImgFit };

export const IMG_POSITIONS: { key: ImgPos; label: string }[] = [
  { key: 'top', label: 'Atas' }, { key: 'bottom', label: 'Bawah' }, { key: 'left', label: 'Kiri' }, { key: 'right', label: 'Kanan' },
];
export const IMG_SIZES: { key: ImgSize; label: string }[] = [
  { key: 'sm', label: 'Kecil' }, { key: 'md', label: 'Sedang' }, { key: 'lg', label: 'Besar' }, { key: 'full', label: 'Penuh' },
];
export const IMG_RATIOS: { key: ImgRatio; label: string }[] = [
  { key: 'auto', label: 'Otomatis (ikut foto)' }, { key: '1:1', label: 'Kotak 1:1' }, { key: '4:3', label: 'Landscape 4:3' }, { key: '16:9', label: 'Lebar 16:9' }, { key: '3:4', label: 'Potret 3:4' },
];
export const IMG_FITS: { key: ImgFit; label: string }[] = [
  { key: 'cover', label: 'Penuhi bingkai (dipotong)' }, { key: 'contain', label: 'Tampilkan utuh' },
];

export const ICONS = ['package', 'palette', 'truck', 'message', 'shield', 'sparkles', 'clock', 'heart', 'star', 'card', 'ruler', 'none'] as const;
export type IconKey = (typeof ICONS)[number];
export const ICON_LABELS: Record<IconKey, string> = {
  package: 'Paket', palette: 'Palet warna', truck: 'Pengiriman', message: 'Chat', shield: 'Garansi', sparkles: 'Kilau',
  clock: 'Waktu', heart: 'Hati', star: 'Bintang', card: 'Pembayaran', ruler: 'Ukuran', none: 'Tanpa ikon',
};

export type HowCard = { icon: IconKey; title: string; text: string; link_label: string; link_url: string; image: SectionImage | null };
export type HowSection = { enabled: boolean; title: string; subtitle: string; columns: 1 | 2 | 3; cards: HowCard[]; image: SectionImage | null };

export type CustomStep = { title: string; text: string; image: SectionImage | null };
export type CustomSection = { enabled: boolean; title: string; text: string; checks: string[]; columns: 2 | 3 | 4; steps: CustomStep[]; image: SectionImage | null };

export type FaqItem = { q: string; a: string; image: SectionImage | null };
export type FaqSection = { enabled: boolean; title: string; subtitle: string; open_first: boolean; items: FaqItem[]; image: SectionImage | null };

export type PageSections = { howto: HowSection; custom: CustomSection; faq: FaqSection };

export const LIMITS = { cards: 6, steps: 8, faq: 30, checks: 8 } as const;

/** Token di jawaban FAQ yang diganti otomatis dengan teks "payment info" dari Pengaturan Website. */
export const PAYMENT_TOKEN = '{{payment_info}}';
/** Token for the catalog minimum order (each product's "Minimal order" in admin). {{moq}} works too. */
export const MOQ_TOKEN = '{moq}';

/* ---------------- default (sama dengan tampilan sebelumnya) ---------------- */

export const defaultImage = (url = ''): SectionImage => ({ url, alt: '', pos: 'top', size: 'md', ratio: '4:3', fit: 'cover' });

export const DEFAULT_HOWTO: HowSection = {
  enabled: true,
  title: 'Cara pesan',
  subtitle: 'Bisa langsung checkout di website, atau tanya dulu lewat WhatsApp.',
  columns: 2,
  cards: [
    { icon: 'package', title: 'Pilih produk', text: 'Cek harga per pcs, ukuran, dan sisa stok di halaman produk.', link_label: 'Lihat katalog', link_url: '/#produk', image: null },
    { icon: 'card', title: 'Masukkan ke keranjang', text: 'Isi jumlahnya, minimal {moq} pcs per produk, lalu checkout.', link_label: '', link_url: '', image: null },
    { icon: 'card', title: 'Bayar', text: 'Ongkir dihitung otomatis dari alamat kamu, lalu pilih cara bayar.', link_label: '', link_url: '', image: null },
    { icon: 'truck', title: 'Dikirim dari gudang', text: 'Pesanan dikirim dari gudang Tangerang ke seluruh Indonesia.', link_label: '', link_url: '', image: null },
  ],
  image: null,
};

export const DEFAULT_CUSTOM: CustomSection = {
  enabled: true,
  title: 'Sablon logo dan tas custom',
  text: 'Logo bisa disablon di tas ready stock. Untuk pesanan besar, ukuran, motif, dan bahan juga bisa dibuat khusus (ukuran custom minimal 5.000 pcs). Kirim logo dan jumlahnya, kami hitungkan harganya.',
  checks: ['Sablon logo', 'Custom ukuran', 'Custom motif', 'Custom bahan'],
  columns: 4,
  steps: [
    { title: 'Kirim kebutuhan', text: 'Jenis tas, jumlah, logo, dan tanggal butuhnya.', image: null },
    { title: 'Pilih bahan dan sablon', text: 'Bahan, ukuran, dan posisi logo disesuaikan budget.', image: null },
    { title: 'Produksi', text: 'Dikerjakan sesuai yang sudah disepakati.', image: null },
    { title: 'Kirim', text: 'Dikirim dari gudang Tangerang ke alamat kamu.', image: null },
  ],
  image: null,
};

export const DEFAULT_FAQ: FaqSection = {
  enabled: true,
  title: 'Pertanyaan yang sering masuk',
  subtitle: '',
  open_first: false,
  items: [
    { q: 'Berapa minimal order?', a: 'Ready stock mulai {moq} pcs per produk. Untuk ukuran custom minimal 5.000 pcs.', image: null },
    { q: 'Bisa sablon logo atau custom motif?', a: 'Bisa. Sablon logo bisa di spunbond, paperbag, dan coolerbag. Untuk pesanan besar, ukuran, motif, dan private label juga bisa diatur.', image: null },
    { q: 'Bagaimana cara memesan?', a: 'Masukkan produk ke keranjang lalu checkout. Kalau mau tanya stok, harga, atau custom dulu, klik tombol WhatsApp.', image: null },
    { q: 'Bagaimana metode pembayarannya?', a: PAYMENT_TOKEN, image: null },
  ],
  image: null,
};

export const defaultSections = (): PageSections => structuredClone({ howto: DEFAULT_HOWTO, custom: DEFAULT_CUSTOM, faq: DEFAULT_FAQ });

/* ---------------- normalisasi ---------------- */

const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
/** Untuk teks panjang: jangan di-trim di tengah, hanya batasi panjang. */
const long = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').slice(0, max).trim() : '');
const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : fallback);
const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);

export function normalizeImage(raw: unknown): SectionImage | null {
  const o = obj(raw);
  if (!o) return null;
  const url = typeof o.url === 'string' ? safeUrl(o.url.trim()) : '';
  if (!url) return null;
  return {
    url,
    alt: str(o.alt, 160),
    pos: pick(o.pos, ['top', 'bottom', 'left', 'right'] as const, 'top'),
    size: pick(o.size, ['sm', 'md', 'lg', 'full'] as const, 'md'),
    ratio: pick(o.ratio, ['auto', '1:1', '4:3', '16:9', '3:4'] as const, '4:3'),
    fit: pick(o.fit, ['cover', 'contain'] as const, 'cover'),
  };
}

const keepImage = normalizeImage;

function list<T>(raw: unknown, fallback: T[], max: number, map: (x: unknown) => T | null): T[] {
  if (!Array.isArray(raw)) return fallback;
  return raw.slice(0, max).map(map).filter((x): x is T => x !== null);
}

export function normalizeHowto(raw: unknown): HowSection {
  const o = obj(raw);
  if (!o) return structuredClone(DEFAULT_HOWTO);
  const cols = Number(o.columns);
  return {
    enabled: bool(o.enabled, true),
    title: str(o.title, 140),
    subtitle: long(o.subtitle, 400),
    columns: cols === 1 || cols === 3 ? cols : 2,
    cards: list(o.cards, DEFAULT_HOWTO.cards, LIMITS.cards, x => {
      const c = obj(x);
      if (!c) return null;
      const label = str(c.link_label, 32);
      const url = c.link_url ? normalizeNavUrl(c.link_url) : '';
      return {
        icon: pick(c.icon, ICONS, 'none'),
        title: str(c.title, 80),
        text: long(c.text, 500),
        link_label: label && url ? label : '',
        link_url: label && url ? url : '',
        image: keepImage(c.image),
      };
    }).filter(c => c.title || c.text || c.image),
    image: keepImage(o.image),
  };
}

export function normalizeCustom(raw: unknown): CustomSection {
  const o = obj(raw);
  if (!o) return structuredClone(DEFAULT_CUSTOM);
  const cols = Number(o.columns);
  return {
    enabled: bool(o.enabled, true),
    title: str(o.title, 140),
    text: long(o.text, 700),
    checks: list<string>(o.checks, DEFAULT_CUSTOM.checks, LIMITS.checks, x => { const s = str(x, 40); return s || null; }),
    columns: cols === 2 || cols === 3 ? cols : 4,
    steps: list(o.steps, DEFAULT_CUSTOM.steps, LIMITS.steps, x => {
      const s = obj(x);
      if (!s) return null;
      return { title: str(s.title, 80), text: long(s.text, 400), image: keepImage(s.image) };
    }).filter(s => s.title || s.text || s.image),
    image: keepImage(o.image),
  };
}

export function normalizeFaq(raw: unknown): FaqSection {
  const o = obj(raw);
  if (!o) return structuredClone(DEFAULT_FAQ);
  return {
    enabled: bool(o.enabled, true),
    title: str(o.title, 140),
    subtitle: long(o.subtitle, 400),
    open_first: bool(o.open_first, false),
    items: list(o.items, DEFAULT_FAQ.items, LIMITS.faq, x => {
      const f = obj(x);
      if (!f) return null;
      return { q: str(f.q, 200), a: long(f.a, 3000), image: keepImage(f.image) };
    }).filter(f => f.q && (f.a || f.image)),
    image: keepImage(o.image),
  };
}

export function normalizeSections(raw: unknown): PageSections {
  const o = obj(raw) ?? {};
  return { howto: normalizeHowto(o.howto), custom: normalizeCustom(o.custom), faq: normalizeFaq(o.faq) };
}

/** Ganti token {{payment_info}} di teks FAQ. */
export const fillTokens = (text: string, s: Pick<SiteSettings, 'payment_info'>) => text.split(PAYMENT_TOKEN).join(s.payment_info || '');

/** Older FAQ answers saved in the database hard-coded the number ("mulai dari 50 pcs"); those are read as the {moq} token. */
const LEGACY_MOQ = /mulai (dari )?\d[\d.]*\s?pcs/gi;

/**
 * Replace {moq} / {{moq}} in every section text with the live catalog minimum order.
 * Runs for the public site only (lib/data.ts); the admin editor keeps the raw token.
 */
export function fillSectionMoq(s: PageSections, moq: number | undefined): PageSections {
  const n = moq && moq > 0 ? moq.toLocaleString('id-ID') : 'sesuai halaman produk';
  const f = (t: string) => t.replace(/\{\{?moq\}?\}/gi, n);
  return {
    howto: { ...s.howto, title: f(s.howto.title), subtitle: f(s.howto.subtitle), cards: s.howto.cards.map(c => ({ ...c, title: f(c.title), text: f(c.text) })) },
    custom: { ...s.custom, title: f(s.custom.title), text: f(s.custom.text), checks: s.custom.checks.map(f), steps: s.custom.steps.map(st => ({ ...st, title: f(st.title), text: f(st.text) })) },
    faq: {
      ...s.faq, title: f(s.faq.title), subtitle: f(s.faq.subtitle),
      items: s.faq.items.map(i => ({ ...i, q: f(i.q), a: f(/minim|moq/i.test(i.q) ? i.a.replace(LEGACY_MOQ, 'mulai {moq} pcs') : i.a) })),
    },
  };
}
