/**
 * Metode pembayaran yang ditampilkan ke pengunjung.
 *
 * Pembayaran online diproses lewat DOKU Checkout (lihat lib/doku.ts dan app/api/doku/notification).
 * Di database metodenya tetap bernama 'qris' (nilai lama), artinya "bayar online lewat payment gateway".
 * Aktif/tidaknya ditentukan di SERVER (ada key DOKU + database pesanan terpasang),
 * bukan lewat env NEXT_PUBLIC_*, supaya tidak bisa "dinyalakan" dari browser.
 */
export type PaymentMethod = { id: 'qris' | 'transfer' | 'whatsapp'; name: string; description: string };

export const paymentMethods: PaymentMethod[] = [
  { id: 'qris', name: 'Bayar online (DOKU)', description: 'Virtual Account bank, QRIS, atau bayar di Indomaret/Alfamart. Biaya layanan sesuai metode, pesanan terkonfirmasi otomatis.' },
  { id: 'transfer', name: 'Transfer bank (konfirmasi admin)', description: 'Setelah pesanan dibuat, transfer ke rekening yang tertera di halaman pesanan, lalu kirim bukti transfer ke admin lewat WhatsApp.' },
  { id: 'whatsapp', name: 'Pesan via WhatsApp', description: 'Untuk order besar, custom, atau transfer bank: tim kami bantu cek stok dan kirim detail pembayaran.' },
];

const hasDb = () => !!(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY);

/** Fintar LIVE (key ft_live_ terpasang) → pembayaran online untuk semua pembeli. Lihat lib/fintar.ts. */
export const fintarLive = () => (process.env.FINTAR_SECRET_KEY?.trim() || '').startsWith('ft_live_');

/**
 * DOKU hanya dipakai untuk tagihan BARU kalau DOKU_ENABLED=true (sejak 19 Des 2026 pembayaran online pakai Fintar).
 * Tagihan DOKU lama tetap diproses webhook/cek status selama key DOKU masih terpasang.
 */
export const dokuEnabled = () =>
  process.env.DOKU_ENABLED === 'true' && !!process.env.DOKU_CLIENT_ID?.trim() && !!process.env.DOKU_SECRET_KEY?.trim();

/**
 * Pembayaran online siap dipakai untuk semua pembeli? (Fintar live, atau DOKU dinyalakan lagi, + secret key Supabase.)
 * Kalau tidak: transfer bank manual (MANUAL_BANK_INFO) dan konfirmasi ke admin.
 * Hanya bernilai benar di server; di browser selalu false karena env-nya tidak pernah dikirim ke sana.
 */
export const onlinePayReady = () => hasDb() && (fintarLive() || dokuEnabled());

/** Nama gateway yang ditampilkan ke pembeli. */
export const onlineGateway = () => (fintarLive() || !dokuEnabled() ? 'Fintar' : 'DOKU');

/** Rekening transfer manual (dipakai kalau pembayaran online belum/tidak tersedia). */
export const MANUAL_BANK_INFO = 'Bank BCA: 7335119444 a.n. Zheng Yanyan';
