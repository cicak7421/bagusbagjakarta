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

/**
 * Pembayaran online (DOKU) benar-benar siap dipakai? (Client ID + Secret Key DOKU + secret key Supabase sudah dipasang di server.)
 * Hanya bernilai benar di server; di browser selalu false karena env-nya tidak pernah dikirim ke sana.
 */
export const onlinePayReady = () =>
  !!process.env.DOKU_CLIENT_ID?.trim() && !!process.env.DOKU_SECRET_KEY?.trim() && !!(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY);
