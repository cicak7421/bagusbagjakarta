'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy } from 'lucide-react';
import { money } from '@/lib/format';
import type { FintarBill } from '@/lib/fees';

/** Tagihan Fintar yang dibayar langsung di halaman kita: gambar QRIS atau nomor Virtual Account. */
export default function FintarBillView({ bill, total }: { bill: FintarBill; total: number }) {
  const [img, setImg] = useState('');
  const [copied, setCopied] = useState('');

  useEffect(() => {
    if (bill.type !== 'qr' || !bill.qr) return;
    let live = true;
    QRCode.toDataURL(bill.qr, { margin: 1, width: 560, errorCorrectionLevel: 'M' }).then(u => { if (live) setImg(u); }).catch(() => setImg(''));
    return () => { live = false; };
  }, [bill.type, bill.qr]);

  const copy = async (text: string, key: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(''), 1800); } catch { /* clipboard ditolak browser */ }
  };
  const fee = bill.amount - Math.round(total);

  return (
    <div className="fbill">
      <dl className="payfee">
        <div><dt>Total pesanan</dt><dd className="num">{money(total)}</dd></div>
        <div><dt>Biaya layanan {bill.type === 'qr' ? 'QRIS' : 'Virtual Account'}</dt><dd className="num">{money(fee)}</dd></div>
        <div className="grand"><dt>Yang dibayar</dt><dd className="num">{money(bill.amount)}</dd></div>
      </dl>

      {bill.type === 'qr' ? (
        <div className="fbill-qr">
          {img ? <img src={img} alt="Kode QRIS pembayaran" width={280} height={280} /> : <span className="spin" aria-label="Membuat kode QR" />}
          <p>Scan pakai aplikasi e-wallet atau m-banking apa pun (GoPay, OVO, DANA, ShopeePay, BCA, dll.).</p>
          {img && <a className="linkbtn" href={img} download="qris-bagusbag.png">Simpan gambar QR</a>}
        </div>
      ) : (
        <div className="fbill-va">
          <span className="fbill-label">Nomor Virtual Account {bill.bank}</span>
          <div className="fbill-row">
            <b className="num fbill-code">{bill.code}</b>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => copy(bill.code!, 'code')}>
              {copied === 'code' ? <><Check size={15} aria-hidden="true" /> Tersalin</> : <><Copy size={15} aria-hidden="true" /> Salin</>}
            </button>
          </div>
          <span className="fbill-label">Jumlah transfer (harus tepat)</span>
          <div className="fbill-row">
            <b className="num">{money(bill.amount)}</b>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => copy(String(bill.amount), 'amt')}>
              {copied === 'amt' ? <><Check size={15} aria-hidden="true" /> Tersalin</> : <><Copy size={15} aria-hidden="true" /> Salin</>}
            </button>
          </div>
        </div>
      )}

      <ol className="paysteps">
        {bill.type === 'qr' ? (
          <>
            <li>Buka aplikasi e-wallet atau m-banking, pilih bayar/scan QRIS.</li>
            <li>Scan kode QR di atas (atau simpan gambarnya lalu upload dari galeri).</li>
            <li>Pastikan nominalnya <b className="num">{money(bill.amount)}</b>, lalu konfirmasi.</li>
          </>
        ) : (
          <>
            <li>Buka m-banking / ATM {bill.bank}, pilih Transfer → Virtual Account. Dari bank lain: pilih transfer ke {bill.bank}.</li>
            <li>Masukkan nomor Virtual Account di atas, cek nama dan nominal <b className="num">{money(bill.amount)}</b>.</li>
            <li>Selesaikan transfer.</li>
          </>
        )}
        <li>Halaman ini otomatis berubah menjadi <b>Sudah dibayar</b> setelah pembayaran masuk.</li>
      </ol>
    </div>
  );
}
