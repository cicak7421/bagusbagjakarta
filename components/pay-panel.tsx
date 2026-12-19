'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Clock, CreditCard, ExternalLink, Landmark, MessageCircle, RefreshCw, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { money } from '@/lib/format';
import { amountToPay, channelInfo, FINTAR_CHANNELS, FINTAR_MAX, FINTAR_VA_MIN, fintarDeliveryDate, fintarNeedsDelivery, fintarFee, fintarInfo, isFintarMethod, PAY_CHANNELS, QRIS_MAX, serviceFee, type FintarMethod, type PayChannel } from '@/lib/fees';

type Props = {
  orderNumber: string;
  total: number;
  paymentStatus: string;
  /** Link halaman bayar DOKU yang masih aktif (kolom payment_qr_url). */
  qrUrl: string | null;
  expiresAt: string | null;
  /** Pembayaran online bisa dipakai (DOKU aktif & total di bawah batas). Kalau false, transfer manual / WhatsApp. */
  qrisAvailable: boolean;
  overLimit: boolean;
  waHref: string;
  /** Info rekening dari Pengaturan Website (payment_info). */
  paymentInfo?: string;
  /** Ongkir sudah tercantum di total? Kalau belum, customer menunggu konfirmasi total dari admin dulu. */
  shippingSet?: boolean;
  /** Link WhatsApp berisi pesan "sudah transfer" untuk pesanan ini. */
  waPaidHref?: string;
  /** Metode bayar dari tagihan DOKU yang sedang aktif (dari nomor tagihan). */
  activeChannel?: PayChannel | FintarMethod | null;
  /** Akun ini membayar lewat Fintar (gateway kedua, lihat lib/fintar.ts). Kalau true, hanya opsi Fintar yang tampil. */
  fintar?: boolean;
};

type Ch = PayChannel | FintarMethod;
const feeOf = (c: Ch, total: number) => (isFintarMethod(c) ? fintarFee(c, total) : serviceFee(c, total));
const payOf = (c: Ch, total: number) => (isFintarMethod(c) ? Math.round(total) + fintarFee(c, total) : amountToPay(c, total));
const labelOf = (c: Ch) => (isFintarMethod(c) ? fintarInfo(c).label : channelInfo(c).label);
/** Jenis metode (untuk petunjuk bayar), sama untuk DOKU dan Fintar. */
const kindOf = (c: Ch | null) => (c === 'fintar_va' ? 'va' : c === 'fintar_qris' ? 'qris' : c);

const fmtLeft = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
/** Sisa waktu di bawah ini: lencana hitung mundur berubah jadi warna peringatan. */
const HURRY_MS = 5 * 60 * 1000;

/** Kotak pembayaran di halaman pesanan: buka halaman bayar DOKU, lalu pantau sampai lunas. */
export default function PayPanel(p: Props) {
  const [qr, setQr] = useState(p.paymentStatus === 'pending' ? p.qrUrl : null);
  const [expires, setExpires] = useState(p.paymentStatus === 'pending' ? p.expiresAt : null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [paid, setPaid] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [channel, setChannel] = useState<Ch>(p.activeChannel ?? (p.fintar ? 'fintar_qris' : 'va'));
  const [activeCh, setActiveCh] = useState<Ch | null>(p.paymentStatus === 'pending' ? p.activeChannel ?? null : null);
  const gw = p.fintar ? 'Fintar' : 'DOKU';
  const [picking, setPicking] = useState(false);
  const qrisTooBig = amountToPay('qris', p.total) > QRIS_MAX;

  const left = expires ? new Date(expires).getTime() - now : 0;
  const active = !!qr && left > 0 && !paid && !picking;

  const create = useCallback(async () => {
    if (busy) return;
    setBusy(true); setErr('');
    try {
      const res = await fetch(`/api/orders/${p.orderNumber}/pay`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ channel }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { setErr(j.error || 'Gagal membuka halaman pembayaran. Coba lagi sebentar lagi.'); return; }
      setQr(j.pay_url); setExpires(j.expires_at); setActiveCh(j.channel ?? channel); setPicking(false); setNow(Date.now());
      // Langsung ke halaman bayar gateway; setelah bayar, DOKU mengarahkan kembali ke halaman pesanan ini.
      location.assign(j.pay_url);
    } catch { setErr('Tidak bisa terhubung ke server. Cek koneksi internet lalu coba lagi.'); }
    finally { setBusy(false); }
  }, [busy, p.orderNumber, channel]);

  // Hitung mundur + cek status tiap 5 detik selama kode QR aktif dan tab sedang dibuka
  useEffect(() => {
    if (!active) return;
    let n = 0;
    timer.current = setInterval(async () => {
      setNow(Date.now());
      if (++n % 5 !== 0 || document.hidden) return;
      try {
        const res = await fetch(`/api/orders/${p.orderNumber}/status`, { cache: 'no-store' });
        if (!res.ok) return;
        const j = await res.json();
        if (j.payment_status === 'paid') { setPaid(true); setTimeout(() => location.reload(), 1500); }
        else if (j.payment_status === 'expired' || j.payment_status === 'failed') { setQr(null); setExpires(null); }
      } catch { /* coba lagi di putaran berikutnya */ }
    }, 1000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [active, p.orderNumber]);

  // Batal: konfirmasi di tempat (bukan dialog browser)
  const [asking, setAsking] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  async function cancel() {
    if (cancelling) return;
    setCancelling(true); setErr('');
    const { error } = await createClient().rpc('cancel_my_order', { p_order_number: p.orderNumber });
    if (error) { setErr(error.code === 'P0001' ? error.message : 'Gagal membatalkan pesanan. Coba lagi.'); setCancelling(false); setAsking(false); return; }
    location.reload();
  }

  if (paid) return (
    <div className="paypanel paid" role="status">
      <CheckCircle2 size={40} aria-hidden="true" />
      <b>Pembayaran diterima</b>
      <p>Terima kasih! Pesanan kamu segera kami proses.</p>
    </div>
  );

  const expired = !picking && !active && (!!qr || p.paymentStatus === 'expired');

  return (
    <div className="paypanel receipt">
      <h2>Pembayaran</h2>
      <div className="paytotal"><span>{p.qrisAvailable || p.shippingSet !== false ? 'Total tagihan' : 'Subtotal (ongkir menyusul)'}</span><b className="num">{money(p.total)}</b></div>

      {!p.qrisAvailable ? (
        <>
          <p className="paymode"><Landmark size={18} aria-hidden="true" /> <b>Transfer bank manual</b></p>
          {p.shippingSet ? (
            <ol className="paysteps">
              <li>Transfer tepat <b className="num">{money(p.total)}</b> ke rekening di bawah.</li>
              <li>Klik <b>Konfirmasi sudah transfer</b> dan kirim foto/screenshot bukti transfer ke admin.</li>
              <li>Admin mengecek pembayaran, lalu status pesanan berubah menjadi <b>Sudah dibayar</b>.</li>
            </ol>
          ) : (
            <ol className="paysteps">
              <li>Klik <b>Minta total tagihan</b>. Admin mengonfirmasi ongkos kirim dan total akhir lewat WhatsApp.</li>
              <li>Transfer sesuai total dari admin ke rekening di bawah.</li>
              <li>Kirim foto/screenshot bukti transfer di chat yang sama. Admin akan menandai pesanan <b>Sudah dibayar</b>.</li>
            </ol>
          )}
          {p.paymentInfo?.trim() && <div className="bankinfo"><span>Rekening pembayaran</span><p>{p.paymentInfo.trim()}</p></div>}
          {p.overLimit && <p className="msg"><AlertCircle aria-hidden="true" /><span>Total di atas Rp 10.000.000, pembayaran hanya lewat transfer bank.</span></p>}
          {p.shippingSet
            ? <a className="btn btn-wa btn-lg btn-block" href={p.waPaidHref || p.waHref} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Konfirmasi sudah transfer</a>
            : <a className="btn btn-wa btn-lg btn-block" href={p.waHref} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Minta total tagihan via WhatsApp</a>}
          {p.shippingSet && <a className="btn btn-outline btn-block" href={p.waHref} target="_blank" rel="noopener noreferrer">Tanya admin dulu</a>}
        </>
      ) : active ? (
        <>
          {activeCh && (
            <dl className="payfee">
              <div><dt>Total pesanan</dt><dd className="num">{money(p.total)}</dd></div>
              <div><dt>Biaya layanan {labelOf(activeCh)}</dt><dd className="num">{money(feeOf(activeCh, p.total))}</dd></div>
              <div className="grand"><dt>Yang dibayar</dt><dd className="num">{money(payOf(activeCh, p.total))}</dd></div>
            </dl>
          )}
          <p className="paynote">Halaman pembayaran {gw}{activeCh ? ` (${labelOf(activeCh)})` : ''} untuk pesanan ini masih aktif. Lanjutkan pembayaran, lalu halaman ini otomatis berubah setelah pembayaran diterima.</p>
          <p className={left < HURRY_MS ? 'badge big badge--warn qrtimer' : 'badge big qrtimer'} aria-live="off">
            <Clock size={16} aria-hidden="true" /><span>Berlaku <b className="num">{fmtLeft(left)}</b> lagi</span>
          </p>
          <a className="btn btn-primary btn-lg btn-block" href={qr!}><ExternalLink size={18} aria-hidden="true" /> Lanjutkan pembayaran</a>
          <ol className="paysteps">
            <li>Ikuti petunjuk di halaman {gw}{kindOf(activeCh) === 'va' ? ' (pilih bank, lalu transfer ke nomor Virtual Account)' : kindOf(activeCh) === 'retail' ? ' (bawa kode bayar ke kasir Indomaret/Alfamart)' : kindOf(activeCh) === 'qris' ? ' (scan kode QR dari aplikasi e-wallet/m-banking)' : ''}.</li>
            <li>Pastikan nominalnya <b className="num">{money(activeCh ? payOf(activeCh, p.total) : p.total)}</b>, lalu selesaikan pembayaran.</li>
            <li>Setelah berhasil, kamu kembali ke halaman ini dan status pesanan berubah menjadi <b>Sudah dibayar</b>.</li>
          </ol>
          <button type="button" className="linkbtn" onClick={() => setPicking(true)}>Ganti metode pembayaran</button>
        </>
      ) : (
        <>
          {expired
            ? <p className="msg msg--warn"><AlertTriangle aria-hidden="true" /><span>Link pembayaran sebelumnya sudah kedaluwarsa. Klik tombol di bawah untuk membuat yang baru.</span></p>
            : <p className="paynote">Pilih metode pembayaran. Biaya layanan sesuai metode, pesanan terkonfirmasi otomatis.</p>}
          <div className="paychoice" role="radiogroup" aria-label="Metode pembayaran">
            {p.fintar ? FINTAR_CHANNELS.map(ch => {
              const off = payOf(ch.id, p.total) > FINTAR_MAX || (ch.id === 'fintar_va' && payOf(ch.id, p.total) < FINTAR_VA_MIN);
              return (
                <label key={ch.id} className={`paychoice-item${channel === ch.id ? ' on' : ''}${off ? ' off' : ''}`}>
                  <input type="radio" name="paych" value={ch.id} checked={channel === ch.id} disabled={off} onChange={() => setChannel(ch.id)} />
                  <span className="paychoice-text"><b>{ch.label}</b><small>{off ? (payOf(ch.id, p.total) > FINTAR_MAX ? 'Tidak tersedia: maksimal Rp 10 juta' : 'Tidak tersedia: minimal Rp 10.000') : ch.desc}</small></span>
                  <span className="paychoice-fee"><small>Biaya layanan</small><b className="num">+{money(feeOf(ch.id, p.total))}</b><small>{ch.feeLabel}</small></span>
                </label>
              );
            }) : PAY_CHANNELS.map(ch => {
              const off = ch.id === 'qris' && qrisTooBig;
              return (
                <label key={ch.id} className={`paychoice-item${channel === ch.id ? ' on' : ''}${off ? ' off' : ''}`}>
                  <input type="radio" name="paych" value={ch.id} checked={channel === ch.id} disabled={off} onChange={() => setChannel(ch.id)} />
                  <span className="paychoice-text"><b>{ch.label}</b><small>{off ? 'Tidak tersedia: maksimal Rp 10 juta' : ch.desc}</small></span>
                  <span className="paychoice-fee"><small>Biaya layanan</small><b className="num">+{money(serviceFee(ch.id, p.total))}</b>{ch.id === 'qris' && <small>{ch.feeLabel}</small>}</span>
                </label>
              );
            })}
          </div>
          <dl className="payfee">
            <div><dt>Total pesanan</dt><dd className="num">{money(p.total)}</dd></div>
            <div><dt>Biaya layanan {labelOf(channel)}</dt><dd className="num">{money(feeOf(channel, p.total))}</dd></div>
            <div className="grand"><dt>Total bayar</dt><dd className="num">{money(payOf(channel, p.total))}</dd></div>
          </dl>
          {isFintarMethod(channel) && fintarNeedsDelivery(payOf(channel, p.total)) && (
            <p className="paynote"><Clock size={15} aria-hidden="true" style={{ verticalAlign: '-2px' }} /> Estimasi pesanan dikirim / siap diambil paling lambat <b>{new Date(`${fintarDeliveryDate()}T00:00:00+07:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })}</b>. Setelah barang diterima, konfirmasi di halaman Fintar.</p>
          )}
          <button type="button" className="btn btn-primary btn-lg btn-block" onClick={create} disabled={busy}>
            {busy ? <><span className="spin" aria-hidden="true" /> Membuka pembayaran…</> : qr && !picking ? <><RefreshCw size={18} aria-hidden="true" /> Buat link pembayaran baru</> : <><CreditCard size={18} aria-hidden="true" /> Bayar {money(payOf(channel, p.total))}</>}
          </button>
          {picking && <button type="button" className="linkbtn" onClick={() => setPicking(false)}>Kembali ke pembayaran yang aktif</button>}
          <p className="paynote"><ShieldCheck size={15} aria-hidden="true" style={{ verticalAlign: '-2px' }} /> Pembayaran diproses oleh {gw}. Kami tidak menyimpan data kartu atau rekening kamu.</p>
        </>
      )}

      {err && <p className="msg msg--danger" role="alert"><AlertCircle aria-hidden="true" /><span>{err}</span></p>}

      {asking && !active && (
        <div className="cancelask" role="group" aria-label="Konfirmasi pembatalan pesanan">
          <p className="msg msg--warn"><AlertTriangle aria-hidden="true" /><span>Batalkan pesanan ini?</span></p>
          <div className="btnrow">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setAsking(false)} disabled={cancelling} autoFocus>Tidak jadi</button>
            <button type="button" className="btn btn-danger btn-sm" onClick={cancel} disabled={cancelling}>{cancelling ? <><span className="spin" aria-hidden="true" /> Membatalkan…</> : 'Ya, batalkan'}</button>
          </div>
        </div>
      )}

      <div className="payfoot">
        <a href={p.waHref} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true" /> Butuh bantuan? Chat admin</a>
        {!active && !asking && <button type="button" className="linkbtn danger" onClick={() => setAsking(true)}>Batalkan pesanan</button>}
      </div>
    </div>
  );
}
