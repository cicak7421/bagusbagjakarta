-- Pesanan baru default "transfer manual" (dikonfirmasi admin). Kalau QRIS Midtrans aktif,
-- server (app/api/checkout) otomatis mengubahnya menjadi 'qris' saat pesanan dibuat. Aman dijalankan berulang.
alter table public.orders alter column payment_method set default 'manual';
-- Pesanan yang masih menunggu bayar dan belum pernah membuat kode QRIS ikut dipindah ke transfer manual
update public.orders set payment_method = 'manual'
 where status = 'pending_payment' and payment_method = 'qris' and payment_attempt = 0;
notify pgrst, 'reload schema';
