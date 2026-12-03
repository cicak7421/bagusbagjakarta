const isDev = process.env.NODE_ENV !== 'production';
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : '';

// CSP: Next.js butuh 'unsafe-inline' untuk script hidrasi bawaan (tanpa nonce).
// Sisanya diketatkan: tidak boleh di-iframe, tidak ada <object>, form hanya ke diri sendiri.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' https:",
  "font-src 'self' data:",
  `connect-src 'self' ${supabaseHost} ${supabaseHost ? supabaseHost.replace('https://', 'wss://') : ''} ${isDev ? 'ws:' : ''}`.trim(),
  'frame-src https://www.google.com https://maps.google.com',
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Hosting sendiri (VPS/cPanel Node): build menghasilkan .next/standalone berisi server.js + dependensi minimal.
  // Jalankan dengan: npm run build && npm run start:prod (lihat README → Hosting sendiri).
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  compress: true,
  // Gambar remote dikecilkan & dikonversi ke AVIF/WebP oleh Next (lihat lib/img.ts)
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      ...(supabaseHost ? [{ protocol: 'https', hostname: new URL(supabaseHost).hostname }] : []),
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'i.imgur.com' },
    ],
  },
  // CSS sengaja TIDAK disisipkan ke HTML (experimental.inlineCss mati): lembar gaya toko besar dan dipakai
  // semua halaman, jadi lebih hemat sebagai file statis yang di-cache sekali daripada terulang di tiap dokumen
  // (dengan inlineCss tiap halaman membawa CSS dua kali: di <style> dan di payload RSC).
  // Domain lama dialihkan permanen ke domain resmi supaya Google hanya mengindeks satu alamat.
  // Domain resmi = NEXT_PUBLIC_SITE_URL, KECUALI env itu masih menunjuk ke domain lama (sama dengan lib/site.ts),
  // maka dipakai https://bagusbagus88.com. Domain lama default: bagusbagjakarta.vercel.app & trejoyease.vercel.app. /api tidak ikut dialihkan (webhook pembayaran).
  async redirects() {
    const old = (process.env.OLD_HOSTS || "bagusbagjakarta.vercel.app,trejoyease.vercel.app").split(",").map(h => h.trim()).filter(Boolean);
    const fromEnv = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
    const site = new URL(fromEnv && !old.some(h => fromEnv.includes(h)) ? fromEnv : "https://bagusbagus88.com");
    // www.<domain> ikut dialihkan ke domain tanpa www (sebelumnya www tampil 200 = konten ganda di mata Google)
    const www = site.host.startsWith("www.") ? site.host.slice(4) : `www.${site.host}`;
    return [...old, www].filter(h => h !== site.host).map(host => ({
      source: "/:path((?!api/).*)",
      has: [{ type: "host", value: host }],
      destination: `${site.origin}/:path`,
      permanent: true,
    }));
  },
  async headers() {
    return [
      // Aset publik (logo, ikon, gambar di /public) di-cache lama oleh browser/CDN
      {
        source: '/:file(.+[.](?:svg|png|jpg|jpeg|webp|avif|ico|woff2))',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' }],
      },
      // Halaman (HTML/RSC) jangan disimpan CDN Hostinger: Next sudah menyimpan halaman sendiri (ISR, ~10 ms),
      // dan cache CDN membuat perubahan dari admin baru tampil setelah s-maxage habis (revalidatePath tidak
      // bisa membersihkan cache CDN). Aset statis (_next/static, gambar, file berekstensi) tetap di-cache CDN.
      {
        source: '/:path((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)',
        headers: [
          { key: 'CDN-Cache-Control', value: 'no-store' },
          { key: 'Surrogate-Control', value: 'no-store' },
        ],
      },
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(self), usb=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        ],
      },
    ];
  },
};
export default nextConfig;
