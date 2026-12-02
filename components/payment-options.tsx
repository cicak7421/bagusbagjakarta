import { Landmark, MessageCircle, QrCode } from 'lucide-react';
import { paymentMethods } from '@/lib/payments';

/** Daftar metode bayar. Bayar online (DOKU) kalau aktif di server; kalau belum, transfer bank manual (dikonfirmasi admin). */
export function PaymentOptions({ compact = false, qris = false }: { compact?: boolean; qris?: boolean }) {
  return (
    <ul className={compact ? 'paylist compact' : 'paylist'} aria-label="Metode pembayaran">
      {paymentMethods.filter(m => (qris ? m.id !== 'transfer' : m.id !== 'qris')).map(m => (
        <li key={m.id} className="payitem">
          <span className="payicon" aria-hidden="true">{m.id === 'whatsapp' ? <MessageCircle size={20} /> : m.id === 'transfer' ? <Landmark size={20} /> : <QrCode size={20} />}</span>
          <span className="paytext">
            <b>{m.name}</b>
            {!compact && <small>{m.description}</small>}
          </span>
        </li>
      ))}
    </ul>
  );
}
