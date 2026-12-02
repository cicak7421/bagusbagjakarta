# Bagus-Bagus — Goodie Bag Store (PT. Dinamika Abadi Indonesia)

Toko online B2B/reseller (Next.js 16 + Supabase): katalog dengan varian warna/motif/ukuran, **keranjang & checkout**, **akun customer**, **pesanan + cek status**, pembayaran **QRIS via Midtrans**, panel admin (produk, pesanan, konten, blog), dan pemesanan via WhatsApp untuk order custom/besar.

## Setup
1. `cp .env.example .env.local` lalu isi variabelnya (lihat bagian **Environment variables**).
2. Supabase → SQL Editor, jalankan **berurutan**: `supabase/schema.sql` → `supabase/sizes.sql` → `supabase/blog.sql` → `supabase/nav-links.sql` → `supabase/promo-popup.sql` → `supabase/page-sections.sql` → `supabase/security.sql` → `supabase/orders.sql`.
3. Supabase → Auth → buat user admin (email/password), lalu jalankan baris `insert into public.admin_users ...` di akhir `security.sql` (ganti emailnya).
4. `npm install` → `npm run dev` → buka `/admin`.

> Setiap kali menjalankan ulang file SQL lain, jalankan lagi `security.sql` lalu `orders.sql` sesudahnya.

## Menu navigasi & notifikasi admin
- **Admin → Website → Menu Navigasi**: ubah nama, link, urutan, dan "Tab baru" untuk tiap menu navbar. Link boleh `/#produk` (scroll ke bagian), `/blog/slug-artikel`, atau `https://…`.
- Menu "Custom" bawaan membuka artikel `/blog/custom-goodie-bag` di tab baru (dibuat oleh `supabase/nav-links.sql`, isinya bisa diedit di Admin → Blog).
- Setiap simpan/hapus di admin menampilkan notifikasi **Berhasil/Gagal** (pojok kanan atas), tombol berubah "Menyimpan…", dan penyimpanan yang diam-diam ditolak database (mis. akun belum terdaftar admin) kini dilaporkan sebagai error.

## Konten Halaman (Cara Pesan, Custom, FAQ)
**Admin → Konten Halaman** punya tiga tab: *Cara Pesan*, *Custom*, dan *FAQ*. Di tiap tab kamu bisa:
- mengubah judul, teks, ikon, link tombol, poin, langkah, dan pertanyaan/jawaban; menambah, menghapus, dan menggeser urutan;
- menyisipkan **foto** di tiga tingkat: seluruh section, tiap kartu/langkah, dan tiap jawaban FAQ;
- mengatur **tata letak foto**: posisi (atas/bawah/kiri/kanan), ukuran, bentuk bingkai (1:1, 4:3, 16:9, 3:4, otomatis), dan isi bingkai (dipotong/utuh), lengkap dengan pratinjau langsung;
- menyembunyikan section, atau mengembalikannya ke teks bawaan.

Di HP, posisi kiri/kanan otomatis menjadi atas/bawah. Di jawaban FAQ, tulis `{{payment_info}}` untuk memakai teks "payment info" dari Pengaturan Website. Butuh `supabase/page-sections.sql`; kalau belum dijalankan, website memakai teks bawaan dan admin akan memberi tahu saat menyimpan.

## Tampilan HP / Android
- Halaman produk: foto beralih halus (foto lama tetap tampil sampai foto baru selesai dimuat), semua foto varian dimuat di latar belakang, label pilihan tampil di atas foto, dan bar bawah menampilkan thumbnail pilihan (ketuk untuk kembali ke foto besar).
- Menu hamburger di semua halaman, bar pintasan bawah bisa digeser dan otomatis menyorot bagian aktif, target sentuh minimal 44px.

## Popup promosi
**Admin → Website → Popup Promosi**: aktifkan, upload gambar, isi judul/teks/tombol (semua opsional), lalu "Simpan perubahan". Popup muncul otomatis saat website dibuka dan ditutup dengan tombol X (atau klik area gelap / Esc). Tersedia tombol Pratinjau. Butuh `supabase/promo-popup.sql`.

## Fitur baru
- **Warna**: swatch bulat, centang saat dipilih, coret jika stok habis.
- **Motif**: foto motif *atau* pola CSS bawaan (polos, garis, polkadot, kotak, zigzag, diagonal) — tanpa perlu upload.
- Per varian: stok sendiri (kosong = ikut stok produk), tambahan harga/pcs, foto yang mengganti foto utama.
- Jumlah dengan MOQ + estimasi total; pesan WhatsApp otomatis memuat warna, motif, jumlah.
- Stok habis → tombol "Stok habis" + **Ingatkan saya** (WhatsApp). Mobile: bar bawah harga + tombol.
- Admin: editor warna/motif per produk, edit slug, aktif/nonaktif, urutan, bisa-custom.

## Keamanan (yang diperbaiki)
- **RLS**: dulu semua user login bisa edit/hapus apa pun. Sekarang hanya user di `admin_users` (`is_admin()`), termasuk storage & blog.
- **Bug redirect loop** di middleware untuk `/admin/login` diperbaiki; `proxy.ts` (Next 16) juga mengecek admin, `no-store`, `noindex`.
- Security headers + CSP (`next.config.mjs`): anti-clickjacking, nosniff, HSTS, dll.
- Upload: hanya JPG/PNG/WebP/GIF/AVIF (SVG ditolak); gambar dikompres otomatis di browser (resize maks 1600px + WebP, tanpa batas ukuran file asli); bucket tetap membatasi hasil akhir 5 MB, ekstensi dari MIME bukan nama file; dibatasi juga di bucket.
- Validasi DB: harga/stok ≥ 0, MOQ ≥ 1, format slug, varian harus array ≤ 24.
- URL dari database difilter (`safeUrl`) — blokir `javascript:`; warna divalidasi hex.
- Login: pesan error generik, jeda bertahap. Dependency di-pin (bukan `latest`).
- **Checklist di dashboard Supabase**: aktifkan MFA untuk admin & leaked-password protection, set Site URL dan Redirect URLs.

## Environment variables
| Nama | Tempat | Keterangan |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publik | Koneksi Supabase (aman terlihat di browser, dijaga RLS). |
| `NEXT_PUBLIC_SITE_URL` | publik | Alamat website, dipakai canonical/sitemap. |
| `SUPABASE_SECRET_KEY` | **rahasia** | Supabase → Project Settings → API Keys → Secret key. Dipakai server untuk mencatat pembayaran. |
| `DOKU_CLIENT_ID` | server | DOKU Back Office → Integration → API Keys → Client ID. |
| `DOKU_SECRET_KEY` | **rahasia** | DOKU Back Office → Integration → API Keys → Secret Key. |
| `DOKU_IS_PRODUCTION` | server | `true` hanya untuk key produksi. Kosong = sandbox. |

Yang **rahasia** tidak boleh diberi awalan `NEXT_PUBLIC_` dan tidak boleh di-commit. Isi di Vercel → Settings → Environment Variables, lalu **Redeploy**.

## Toko online: akun, keranjang, pesanan
- **Customer**: `/akun/daftar`, `/akun/masuk`, `/akun/lupa-password`. Halaman `/akun` berisi riwayat pesanan dan data alamat; `/akun/pesanan/NOMOR` berisi status, rincian, resi, dan pembayaran.
- **Keranjang** disimpan di browser. Saat checkout yang dikirim ke server hanya id produk, varian, jumlah, dan alamat.
- **Harga, stok, dan total dihitung ulang di database** oleh fungsi `create_order()` (lihat `supabase/orders.sql`). Stok langsung dikurangi saat pesanan dibuat dan dikembalikan otomatis kalau pesanan dibatalkan.
- **Admin → Pesanan**: daftar + filter + cari, isi ongkir (sebelum dibayar), kurir & resi, ubah status (diproses → dikirim → selesai), tandai lunas manual (transfer bank), batalkan.
- Checkout bisa dimatikan tanpa deploy: `update site_settings set checkout_enabled = false;`
- Supabase → Authentication: *Allow new users to sign up* harus **ON** (customer mendaftar sendiri). Admin tetap hanya user di tabel `admin_users`. Isi **Site URL** dan **Redirect URLs** dengan domain website.

## Pembayaran online (DOKU Checkout)
1. Isi `SUPABASE_SECRET_KEY`, `DOKU_CLIENT_ID`, dan `DOKU_SECRET_KEY` di environment variables hosting (Hostinger hPanel → Node.js app), lalu deploy ulang / restart aplikasi. Tanpa key ini website tetap jalan: pesanan dibuat, pembayaran dikonfirmasi admin lewat WhatsApp/transfer.
2. DOKU Back Office → pasang **Notification URL**: `https://DOMAIN/api/doku/notification` (path harus persis `/api/doku/notification`, dipakai untuk verifikasi signature).
3. Aktifkan metode yang diinginkan (QRIS, Virtual Account, e-wallet, dll.) di DOKU Back Office. Halaman bayar DOKU otomatis menampilkan semua metode yang aktif.
4. Uji di sandbox: buat pesanan, klik *Bayar sekarang*, selesaikan pembayaran di halaman DOKU sandbox (simulator), lalu cek status pesanan berubah jadi *Sudah dibayar*.
5. Produksi: ganti ke key produksi dan set `DOKU_IS_PRODUCTION=true`.

Pengamanan pembayaran: nominal selalu dari database; Secret Key hanya di server; status lunas hanya dari notifikasi yang Client-Id dan signature HMAC-SHA256-nya valid (dicek ulang ke API Check Status DOKU); nominal dibandingkan dengan total pesanan; notifikasi ganda tidak berpengaruh; halaman pesanan juga mengecek status langsung ke DOKU kalau notifikasi terlambat. Pembayaran online dibatasi Rp 100.000.000 per transaksi (QRIS sendiri maks. Rp 10 juta, metode lain tetap tersedia); di atas itu diarahkan ke transfer bank.

## Performa & SEO
- Halaman publik statis dengan ISR 5 menit; panel admin memicu pembaruan langsung saat menyimpan (`/api/revalidate`).
- Beranda adalah server component; JavaScript hanya untuk filter katalog, bar pintasan, popup, dan keranjang.
- Sitemap memakai tanggal ubah asli dari database, robots menutup area akun/checkout/API, ikon + manifest, JSON-LD Organization/Product/Breadcrumb/FAQ.
- Halaman kepercayaan: `/tentang-kami`, `/syarat-ketentuan`, `/kebijakan-privasi`, `/kebijakan-pengembalian` (isi kebijakan perlu ditinjau pemilik usaha).

## Catatan
`next/font` mengunduh Plus Jakarta Sans saat build (butuh internet), lalu font di-host sendiri — tidak ada request ke Google saat website dibuka.

## Ongkir otomatis (berat 30 g/pcs)
- Di **keranjang** (Cek ongkir) dan **checkout** (langkah 2) customer memilih tujuan, sistem menghitung berat (`pcs × 30 g`, dibulatkan ke atas per kg, minimal 1 kg) dan menampilkan pilihan kurir + estimasi hari. Total bayar langsung termasuk ongkir.
- Ongkir **dihitung ulang di server** saat pesanan dibuat (`app/api/checkout`), lalu ditulis ke kolom `shipping_cost` & `courier` pesanan (butuh `SUPABASE_SECRET_KEY`). Tanpa secret key, ongkir dicatat di catatan pesanan dan admin tinggal menyalin.
- **Tanpa API key**: tarif dari tabel per provinsi di `lib/shipping.ts` dan `supabase/shipping.sql` (ubah keduanya bersamaan). Jalankan `supabase/shipping.sql` sekali: database menghitung ongkir tabel dan langsung menambahkannya ke total pesanan, tanpa perlu `SUPABASE_SECRET_KEY`.
- **Dengan API RajaOngkir/Komerce (gratis, paket Starter ±100 hit/hari)**: isi `RAJAONGKIR_API_KEY` + `RAJAONGKIR_ORIGIN_ID`. Customer mencari kecamatan, tarif diambil langsung dari JNE/J&T/SiCepat/AnterAja/POS/TIKI. Hasil di-cache 6 jam untuk menghemat kuota; kalau kuota habis/API gangguan, otomatis kembali ke tabel provinsi.
- Berat per pcs bisa diubah di `WEIGHT_PER_PCS_GRAMS` (`lib/shipping.ts`).

## Hosting sendiri (VPS / server Node.js, bukan Vercel)
1. Server dengan Node.js ≥ 20.9. Salin proyek, buat `.env.production` (atau set env di PM2/systemd) berisi variabel dari `.env.example`. `NEXT_PUBLIC_*` dan `RAJAONGKIR_*` harus ada **saat build**.
2. `npm ci && npm run build` → hasilnya `.next/standalone` (sudah termasuk `public/` dan `.next/static`).
3. Jalankan: `PORT=3000 npm start` — atau dengan PM2: `pm2 start .next/standalone/server.js --name tje -i 1 --env PORT=3000`.
4. Pasang Nginx/Caddy di depan (HTTPS + gzip/brotli). Contoh Nginx:
   ```nginx
   location /_next/static/ { proxy_pass http://127.0.0.1:3000; expires 1y; add_header Cache-Control "public, immutable"; }
   location / { proxy_pass http://127.0.0.1:3000; proxy_set_header Host $host; proxy_set_header X-Forwarded-Proto $scheme; proxy_set_header X-Forwarded-Host $host; }
   ```
5. Isi `NEXT_PUBLIC_SITE_URL` dengan domain baru; domain lama di `OLD_HOSTS` otomatis dialihkan 301. Perbarui **Payment Notification URL** Midtrans dan **Site URL/Redirect URLs** Supabase ke domain baru.
6. Optimasi gambar memakai `sharp` (sudah ikut terpasang). Cache halaman ISR disimpan di disk server, jadi pakai satu instance atau disk persisten.

## Live chat (Customer Service online → chat di website, offline → WhatsApp)
1. Supabase → SQL Editor → jalankan `supabase/live-chat.sql` (sekali saja; aman diulang).
2. Admin → **Live Chat** → klik tombol **OFFLINE** sampai menjadi **ONLINE**. Selama tab admin itu terbuka (HP/laptop), pengunjung melihat "CS online" dan bisa chat langsung. Klik **Izinkan notifikasi** supaya ada notifikasi + bunyi saat chat masuk.
3. Tutup tab / klik OFFLINE → dalam ±1,5 menit pengunjung otomatis diarahkan ke WhatsApp (tetap bisa meninggalkan pesan yang muncul di inbox).
- Pengunjung tidak perlu login; percakapan disimpan di browser mereka (token acak) dan di database kamu. Admin bisa menandai **Selesai**, membuka WhatsApp pengunjung (kalau mengisi nomor), atau menghapus percakapan.
- Sapaan pembuka bisa diubah di Admin → Live Chat. Sebelum SQL dijalankan, tombol chat hanya menawarkan WhatsApp.
- **Riwayat chat dihapus otomatis** setelah 7 hari tanpa pesan baru: jalankan juga `supabase/chat-cleanup.sql` (setiap kali menjalankan ulang `live-chat.sql`, jalankan lagi file ini sesudahnya). Masa simpan bisa diubah di file itu.

## Diskon bertingkat (grosir)

1. Supabase → SQL Editor → jalankan `supabase/qty-discounts.sql` (sekali; aman diulang).

2. **Admin → Website → Diskon Bertingkat**: tambah tier, misalnya mulai 500 pcs diskon 5%, mulai 1000 pcs diskon 10%, lalu **Simpan perubahan**.

3. **Admin → Produk & Stok** → tiap produk: *Ikut diskon global*, *Tanpa diskon*, atau *Khusus produk ini* (tier sendiri), lalu simpan produk.

- Diskon dihitung **per baris varian** (produk + warna + motif + ukuran yang sama). Contoh: hitam 600 pcs dapat tier 500+, tetapi hitam 300 + merah 300 tidak.

- Customer melihat tabel tier di halaman produk, harga coret + hemat di keranjang/checkout, dan ajakan "tambah X pcs lagi". Harga final dihitung ulang di database (`create_order`), jadi tidak bisa diakali dari browser; rincian diskon tersimpan di tiap baris pesanan.
