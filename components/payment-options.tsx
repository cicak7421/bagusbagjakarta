import { Landmark, MessageCircle, QrCode } from 'lucide-react';
import { paymentMethods } from '@/lib/payments';

/** Daftar metode bayar. Bayar online (Fintar, atau DOKU kalau dinyalakan) kalau aktif di server; kalau belum, transfer bank manual (dikonfirmasi admin). */
export function PaymentOptions({ compact = false, qris = false, fintar = false }: { compact?: boolean; qris?: boolean; fintar?: boolean }) {
  return (
    <ul className={compact ? 'paylist compact' : 'paylist'} aria-label="Metode pembayaran">
      {paymentMethods.filter(m => (qris ? m.id !== 'transfer' : m.id !== 'qris')).map(m => (
        <li key={m.id} className="payitem">
          <span className="payicon" aria-hidden="true">{m.id === 'whatsapp' ? <MessageCircle size={20} /> : m.id === 'transfer' ? <Landmark size={20} /> : <QrCode size={20} />}</span>
          <span className="paytext">
            <b>{fintar && m.id === 'qris' ? 'Bayar online (QRIS / Virtual Account)' : m.name}</b>
            {!compact && <small>{fintar && m.id === 'qris' ? 'Bayar langsung di halaman pesanan: QRIS, atau Virtual Account BRI, BNI, Mandiri, Permata, CIMB Niaga, Maybank. Biaya layanan QRIS 0,7% + Rp 250 (di atas Rp 250 rb + Rp 700) atau Virtual Account Rp 5.000 (di atas Rp 1 jt: 1%), pesanan terkonfirmasi otomatis.' : m.description}</small>}
          </span>
        </li>
      ))}
    </ul>
  );
}
