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
