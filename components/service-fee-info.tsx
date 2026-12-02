import { money } from '@/lib/format';
import { amountToPay, PAY_CHANNELS, QRIS_MAX, serviceFee } from '@/lib/fees';

/**
 * Info biaya layanan pembayaran online per metode (keranjang & checkout).
 * `base` = perkiraan total pesanan (barang + ongkir). Kalau 0/tidak ada, yang tampil hanya tarifnya.
 */
export function ServiceFeeInfo({ base = 0, title = 'Biaya layanan pembayaran' }: { base?: number; title?: string }) {
  const n = Math.max(0, Math.round(base));
  return (
    <div className="feeinfo">
      <b>{title}</b>
      <ul>
        {PAY_CHANNELS.map(ch => {
          const off = ch.id === 'qris' && n > 0 && amountToPay('qris', n) > QRIS_MAX;
          return (
            <li key={ch.id}>
              <span>{ch.label}</span>
              <span>{off ? 'maks. Rp 10 juta' : n > 0 ? `+${money(serviceFee(ch.id, n))}${ch.id === 'qris' ? ` (${ch.feeLabel})` : ''}` : ch.id === 'qris' ? ch.feeLabel : `+${ch.feeLabel}`}</span>
            </li>
          );
        })}
      </ul>
      <p>Metode bayar dipilih di halaman pesanan setelah checkout. Biaya layanan ditambahkan ke total bayar.</p>
    </div>
  );
}
