'use client';
import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, ChevronDown, Info, Lock } from 'lucide-react';
import { cartSaved, cartTotal, clearCart, lineInfo, useCart } from '@/lib/cart';
import { money } from '@/lib/format';
import { optimizedSrc } from '@/lib/img';
import { safeUrl } from '@/lib/safe';
import { isOrderNumber, ONLINE_PAY_MAX_AMOUNT } from '@/lib/orders';
import { CartEmpty, cartPcs, lineLabel } from '@/components/cart-view';
import { PaymentOptions } from '@/components/payment-options';
import { ServiceFeeInfo } from '@/components/service-fee-info';
import ShippingPicker from '@/components/shipping-picker';
import type { ShipDestination, ShipOption } from '@/lib/shipping';
import type { Profile } from '@/components/account-view';

/**
 * Form checkout. Yang dikirim ke server hanya: id produk, pilihan varian, jumlah, alamat, tujuan, dan id layanan kirim.
 * Harga, stok, subtotal (fungsi database create_order) dan ONGKIR (app/api/checkout) dihitung ulang di server.
 *
 * `qris`     : pembayaran online (DOKU) aktif di server (hanya memengaruhi daftar metode bayar yang ditampilkan).
 * `shipLive` : API kurir aktif di server (cari kecamatan + tarif kurir langsung).
 * `art`      : ilustrasi keadaan kosong dari halaman server (<EmptyArt />).
 */
export default function CheckoutForm({ profile, email, qris = false, fintar = false, shipLive = false, pickup = null, art }: { profile: Profile; email: string; qris?: boolean; fintar?: boolean; shipLive?: boolean; pickup?: ShipOption | null; art?: React.ReactNode }) {
  const items = useCart();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  // Setelah pesanan dibuat keranjang dikosongkan. `placed` mengunci tampilan sukses supaya
  // halaman tidak sempat menampilkan "keranjang kosong" sebelum pindah ke halaman pesanan (bug lama).
  const [placed, setPlaced] = useState<string | null>(null);
  const [ship, setShip] = useState<{ dest: ShipDestination | null; option: ShipOption | null; loading: boolean }>({ dest: null, option: null, loading: false });
  const [f, setF] = useState({ name: profile.full_name, phone: profile.phone, company: profile.company, address: profile.address, city: profile.city, postal_code: profile.postal_code, notes: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const total = cartTotal(items);
  const saved = cartSaved(items);
  const pcs = cartPcs(items);
  const shipCost = ship.option?.cost ?? 0;
  const grand = total + shipCost;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || placed || !items.length || ship.loading) return;
    if (!ship.option || (!ship.dest && ship.option.id !== 'pickup')) {
      setErr('Pilih tujuan dan layanan pengiriman dulu supaya ongkir terhitung.');
      document.getElementById('co-kirim')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map(i => ({ product_id: i.product_id, color: i.color, motif: i.motif, size: i.size, qty: i.qty })),
          shipping: { ...f, phone: f.phone.replace(/[^\d+]/g, '') },
          dest: ship.dest,
          option: ship.option.id,
        }),
      });
      const j = (await r.json().catch(() => ({}))) as { order_number?: string; error?: string };
      if (!r.ok || !isOrderNumber(j.order_number)) {
        setErr(j.error || 'Pesanan gagal dibuat. Coba lagi, atau hubungi admin lewat WhatsApp.');
        setBusy(false); return;
      }
      const no = j.order_number;
      setPlaced(no);   // kunci tampilan sukses DULU…
      clearCart();     // …baru kosongkan keranjang
      location.replace(`/akun/pesanan/${no}?baru=1`);
    } catch { setErr('Tidak bisa terhubung ke server. Cek koneksi internet lalu coba lagi.'); setBusy(false); }
  }

  if (placed) return (
    <div className="emptystate placed" role="status">
      <CheckCircle2 size={56} className="placed-ic" aria-hidden="true" />
      <h2>Pesanan berhasil dibuat</h2>
      <p>Nomor pesanan <b className="num">{placed}</b>. Mengalihkan ke halaman pembayaran…</p>
      <a className="btn btn-primary" href={`/akun/pesanan/${placed}?baru=1`}>Buka pesanan</a>
    </div>
  );
  if (!ready) return (
    <div className="ordergrid" aria-busy="true">
      <span className="vh">Memuat checkout…</span>
      <div className="cart-skel" aria-hidden="true"><span className="skel co-skel" /></div>
      <div className="cart-skel-side skel" aria-hidden="true" />
    </div>
  );
  if (!items.length) return <CartEmpty art={art} title="Keranjang kamu masih kosong" text="Pilih produk dulu sebelum checkout." />;

  const lines = (
    <ul className="lines mini">
      {items.map(i => (
        <li key={i.key}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {safeUrl(i.image) ? <img src={optimizedSrc(safeUrl(i.image), 256)} alt="" width={48} height={48} loading="lazy" decoding="async" /> : <span className="noimg64" />}
          <span className="ln-main"><b>{i.name}</b><small>{[lineLabel(i), `${i.qty.toLocaleString('id-ID')} pcs`, lineInfo(i).percent > 0 ? `diskon ${lineInfo(i).percent}%` : ''].filter(Boolean).join(' · ')}</small></span>
          <b className="ln-total">{money(lineInfo(i).total)}</b>
        </li>
      ))}
    </ul>
  );
  const submitLabel = busy ? <><span className="spin" aria-hidden="true" /> Membuat pesanan…</> : <><Lock size={16} aria-hidden="true" /> Buat pesanan</>;
  const blocked = busy || ship.loading;

  return (
    <form onSubmit={submit} className="ordergrid">
      <div className="ordermain">
        <details className="cosum only-sm">
          <summary>
            <span className="cosum-label">Lihat pesanan ({items.length} barang)</span>
            <b className="num">{money(grand)}</b>
            <ChevronDown size={18} aria-hidden="true" />
          </summary>
          {lines}
        </details>

        <section className="boxed cocard" aria-labelledby="co-ship">
          <h2 id="co-ship"><span className="stepno" aria-hidden="true">1</span>Alamat pengiriman</h2>
          <div className="form">
            <div className="form2">
              <label>Nama penerima<input required minLength={3} maxLength={80} autoComplete="name" value={f.name} onChange={set('name')} /></label>
              <label>Nomor WhatsApp<input required type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="081234567890" value={f.phone} onChange={set('phone')} /></label>
            </div>
            <label><span>Perusahaan / toko <span className="opt-tag">(opsional)</span></span><input maxLength={80} autoComplete="organization" value={f.company} onChange={set('company')} /></label>
            <label>Alamat lengkap<textarea required minLength={10} maxLength={300} rows={3} autoComplete="street-address" placeholder="Nama jalan, nomor, RT/RW, kelurahan, kecamatan" value={f.address} onChange={set('address')} /></label>
            <div className="form2 form2--city">
              <label>Kota / kabupaten<input required minLength={2} maxLength={60} autoComplete="address-level2" value={f.city} onChange={set('city')} /></label>
              <label><span>Kode pos <span className="opt-tag">(opsional)</span></span><input inputMode="numeric" pattern="[0-9]{5}" maxLength={5} autoComplete="postal-code" value={f.postal_code} onChange={set('postal_code')} /></label>
            </div>
            <label><span>Catatan untuk admin <span className="opt-tag">(opsional)</span></span><textarea maxLength={500} rows={2} value={f.notes} onChange={set('notes')} /></label>
            <p className="hintline">Konfirmasi pesanan dikirim ke {email}.</p>
          </div>
        </section>

        <section className="boxed cocard" aria-labelledby="co-kirim-h" id="co-kirim">
          <h2 id="co-kirim-h"><span className="stepno" aria-hidden="true">2</span>Pengiriman &amp; ongkir</h2>
          <ShippingPicker pcs={pcs} live={shipLive} pickup={pickup} onChange={v => setShip({ dest: v.dest, option: v.option, loading: v.loading })} />
        </section>

        <section className="boxed cocard" aria-labelledby="co-pay">
          <h2 id="co-pay"><span className="stepno" aria-hidden="true">3</span>Pembayaran</h2>
          <p className="cocard-lead">Pembayaran dilakukan di halaman pesanan, setelah kamu menekan Buat pesanan.</p>
          <PaymentOptions qris={qris} fintar={fintar} />
          {qris && !fintar && <ServiceFeeInfo base={grand} />}
          {grand > ONLINE_PAY_MAX_AMOUNT && (
            <p className="msg">
              <Info aria-hidden="true" />
              <span>Total di atas Rp 100.000.000 (batas pembayaran online). Setelah pesanan dibuat, pembayaran dilakukan lewat transfer bank dengan bantuan admin.</span>
            </p>
          )}
        </section>
      </div>

      <aside className="orderside" aria-label="Ringkasan pesanan">
        <div className="paypanel">
          <h2>Pesanan kamu</h2>
          <div className="only-lg">{lines}</div>
          <dl className="sums">
            <div><dt>Subtotal ({items.length} jenis · {pcs.toLocaleString('id-ID')} pcs)</dt><dd>{money(total)}</dd></div>
            {saved > 0 && <div className="sums-save"><dt>Termasuk hemat diskon grosir</dt><dd>−{money(saved)}</dd></div>}
            <div>
              <dt>Ongkos kirim{ship.option && <small className="sums-sub">{ship.option.id === 'pickup' || ship.option.id.startsWith('tabel:') ? ship.option.courier : `${ship.option.courier} ${ship.option.service}`} · {ship.option.etd}</small>}</dt>
              <dd>{ship.loading ? <span className="skel sums-skel" /> : ship.option ? money(shipCost) : <span className="badge">Pilih tujuan</span>}</dd>
            </div>
            <div className="grand"><dt>{qris ? 'Total pesanan' : 'Total bayar'}</dt><dd>{money(grand)}</dd></div>
            {qris && fintar && <div className="sums-sub-note"><dt><small className="sums-sub">+ biaya layanan sesuai metode bayar (QRIS 0,7% + Rp 250/700 · VA Rp 5.000, di atas Rp 1 jt 1%)</small></dt></div>}
            {qris && !fintar && <div className="sums-sub-note"><dt><small className="sums-sub">+ biaya layanan sesuai metode bayar (QRIS 0,777% · VA Rp 4.000 · minimarket Rp 5.000)</small></dt></div>}
          </dl>
          {err && <p className="msg msg--danger" id="co-err" role="alert"><AlertCircle aria-hidden="true" /><span>{err}</span></p>}
          <button className="btn btn-primary btn-lg btn-block only-lg" disabled={blocked} aria-describedby={err ? 'co-err' : undefined}>{submitLabel}</button>
          <p className="paynote small">Dengan membuat pesanan kamu menyetujui <a href="/syarat-ketentuan" target="_blank">Syarat &amp; Ketentuan</a>.</p>
          <a className="backlink" href="/keranjang"><ArrowLeft size={16} aria-hidden="true" /> Ubah keranjang</a>
        </div>
      </aside>

      <div className="stickybar">
        {err && <p className="msg msg--danger stickybar-err" aria-hidden="true"><AlertCircle /><span>{err}</span></p>}
        <div className="stickybar-info">
          <span className="stickybar-total">{money(grand)}</span>
          <span className="stickybar-sub">{ship.option ? `Termasuk ongkir ${money(shipCost)}` : 'Pilih tujuan untuk hitung ongkir'}</span>
        </div>
        <button className="btn btn-primary" disabled={blocked} aria-describedby={err ? 'co-err' : undefined}>{submitLabel}</button>
      </div>
    </form>
  );
}
