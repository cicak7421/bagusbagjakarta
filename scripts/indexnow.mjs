#!/usr/bin/env node
/**
 * Kirim daftar URL ke IndexNow (Bing, Yandex, Seznam, dll. — Google tidak memakai IndexNow).
 * Kunci verifikasi disajikan di https://bagusbagus88.com/<KEY>.txt (file di public/).
 *
 * Pakai:
 *   node scripts/indexnow.mjs                 → kirim semua URL dari sitemap.xml live
 *   node scripts/indexnow.mjs /goodie-bag-jakarta /kategori/spunbond   → kirim URL tertentu
 *
 * Tidak butuh login/rahasia: kunci IndexNow memang publik (pemilik situs dibuktikan lewat file kunci).
 */
const HOST = 'bagusbagus88.com';
const SITE = `https://${HOST}`;
const KEY = '75d7f03f38479bccd3ccfd08acabfde1';

async function sitemapUrls() {
  const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim());
}

const args = process.argv.slice(2);
const urls = args.length ? args.map(a => (a.startsWith('http') ? a : `${SITE}${a.startsWith('/') ? '' : '/'}${a}`)) : await sitemapUrls();
if (!urls.length) { console.error('Tidak ada URL untuk dikirim.'); process.exit(1); }

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls.slice(0, 10000) }),
});
console.log(`IndexNow: ${res.status} ${res.statusText} — ${urls.length} URL dikirim`);
if (res.status >= 400) console.log(await res.text());
process.exit(res.status >= 400 ? 1 : 0);
