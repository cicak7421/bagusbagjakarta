/**
 * Identitas & alamat resmi website (dipakai canonical, sitemap, robots, JSON-LD).
 * BRAND = nama toko yang dilihat customer. Nama badan usaha (PT) diatur di Admin → Website → "company name"
 * dan tampil di footer, syarat & ketentuan, dan kebijakan privasi.
 * Domain lama (*.vercel.app) dialihkan permanen ke domain resmi (lihat next.config.mjs),
 * jadi nilai env lama yang masih menunjuk ke sana diabaikan.
 */
export const BRAND = 'Bagus-Bagus';
export const DEFAULT_SITE_URL = 'https://bagusbagus88.com';
export const OLD_HOSTS = ['bagusbagjakarta.vercel.app', 'trejoyease.vercel.app'];

const fromEnv = (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
export const siteUrl = fromEnv && !OLD_HOSTS.some(h => fromEnv.includes(h)) ? fromEnv : DEFAULT_SITE_URL;

/**
 * Lokasi gudang untuk SEO lokal (schema LocalBusiness + halaman /supplier-goodie-bag-tangerang).
 * Koordinat diambil dari link Google Maps di Admin → Website. Kalau gudang pindah, ubah di sini juga.
 */
export const LOCAL = {
  city: 'Tangerang',
  region: 'Banten',
  geo: { latitude: -6.1510335, longitude: 106.6025261 },
  /** Kode pos gudang (Pergudangan 38, Periuk, Kota Tangerang). */
  postalCode: '15131',
  /** Area yang dilayani (dipakai di schema areaServed dan teks halaman Tangerang). */
  areas: ['Kota Tangerang', 'Tangerang Selatan', 'Kabupaten Tangerang', 'Jakarta Barat', 'Jakarta'],
} as const;
