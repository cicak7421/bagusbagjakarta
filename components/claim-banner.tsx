'use client';
import { Gift, X } from 'lucide-react';
import { clearClaim, useClaim } from '@/lib/claim';
import { money } from '@/lib/format';

/** Progres hadiah klaim QR di keranjang: "Tambah Rp xxx lagi" sampai minimal belanja terpenuhi. */
export default function ClaimBanner({ total }: { total: number }) {
  const c = useClaim();
  if (!c) return null;
  const short = Math.max(0, c.min_subtotal - total);
  const pct = c.min_subtotal > 0 ? Math.min(100, Math.round((total / c.min_subtotal) * 100)) : 100;
  return (
    <div className={short ? 'claimbar' : 'claimbar is-done'} role="status">
      <span className="claimbar-ic" aria-hidden="true"><Gift size={20} /></span>
      <div className="claimbar-main">
        <b>{short ? <>Tambah <span className="num">{money(short)}</span> lagi buat dapet {c.title}</> : <>{c.title} kamu sudah aman 🎉</>}</b>
        <small>{short
          ? `Minimal belanja ${money(c.min_subtotal)} (harga barang, belum ongkir). Kode ${c.code} otomatis terpasang saat checkout.`
          : `Hadiah otomatis masuk ke pesanan dengan harga Rp 0 saat checkout (kode ${c.code}).`}</small>
        {c.min_subtotal > 0 && <span className="claimbar-track" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>}
      </div>
      <button type="button" className="claimbar-x" onClick={clearClaim} aria-label="Batalkan klaim hadiah"><X size={16} aria-hidden="true" /></button>
    </div>
  );
}
