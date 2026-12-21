import type { Metadata } from 'next';
import { ArrowRight, Gift, MessageCircle, ShoppingBag, ShoppingCart, Truck } from 'lucide-react';
import { getData } from '@/lib/data';
import { openClaim, type ClaimState } from '@/lib/claim-server';
import { claimTitle, claimWaText, waUrl } from '@/lib/claim-text';
import { cleanVoucherCode, VOUCHER_CODE_RE } from '@/lib/vouchers';
import { money } from '@/lib/format';
import { optimizedSrc } from '@/lib/img';
import { safeUrl } from '@/lib/safe';
import { waLink } from '@/lib/wa';
import { StoreShell, catalogMoq } from '@/components/site-chrome';
import ClaimActivate from '@/components/claim-activate';

// Dinamis: setiap buka halaman = 1 scan (dihitung di database), status kuota/tanggal selalu terbaru
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Klaim hadiah', robots: { index: false, follow: false } };

type Props = { params: Promise<{ kode: string }> };

const fmtDate = (iso: string) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date(iso));

const STATE_TEXT: Record<Exclude<ClaimState, 'ok'>, string> = {
  inactive: 'Promo hadiah ini sedang tidak aktif.',
  not_started: 'Promo hadiah ini belum dimulai.',
  expired: 'Promo hadiah ini sudah berakhir.',
  quota: 'Hadiah untuk promo ini sudah habis diklaim.',
  unavailable: 'Hadiah untuk promo ini sedang tidak tersedia.',
};

export default async function ClaimPage({ params }: Props) {
  const { kode } = await params;
  const code = cleanVoucherCode(decodeURIComponent(kode));
  const [{ settings, products, checkoutEnabled }, c] = await Promise.all([getData(), VOUCHER_CODE_RE.test(code) ? openClaim(code) : Promise.resolve(null)]);

  const shell = (body: React.ReactNode) => (
    <StoreShell settings={settings} checkout={checkoutEnabled} moq={catalogMoq(products)} motion={false}>
      <main id="konten" className="container claimpage">{body}</main>
    </StoreShell>
  );

  if (!c) return shell(
    <section className="claim-empty">
      <Gift size={40} aria-hidden="true" />
      <h1>Kode hadiah tidak ditemukan</h1>
      <p>Coba scan ulang QR-nya, atau tanya admin lewat WhatsApp. Kamu tetap bisa belanja seperti biasa.</p>
      <div className="claim-cta">
        <a className="btn btn-primary btn-lg" href="/produk">Lihat produk <ArrowRight size={18} aria-hidden="true" /></a>
        <a className="btn btn-wa btn-lg" href={waLink(settings)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Chat admin</a>
      </div>
    </section>
  );

  const title = claimTitle(c.title, c.kind, c.percent, c.item?.name);
  const wa = waUrl(settings.whatsapp_number, claimWaText(c.code, title, c.wa_text, c.min_subtotal));
  const img = safeUrl(c.item?.image_url ?? '');
  const ok = c.state === 'ok';
  const what = c.kind === 'free_item' && c.item
    ? `Gratis ${c.item.qty.toLocaleString('id-ID')} pcs ${c.item.name}${c.item.variant ? ` (${c.item.variant})` : ''}`
    : `Diskon ${c.percent.toLocaleString('id-ID')}% untuk harga barang`;

  return shell(
    <>
      <section className={ok ? 'claim-hero' : 'claim-hero is-off'} aria-labelledby="claim-h">
        <div className="claim-art">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {img ? <img src={optimizedSrc(img, 640)} alt={c.item?.name ?? ''} width={320} height={320} /> : <Gift size={96} aria-hidden="true" />}
        </div>
        <div className="claim-copy">
          <p className="claim-kicker">{ok ? 'Selamat, kamu dapat' : 'Promo hadiah'}</p>
          <h1 id="claim-h">{title}</h1>
          <p className="claim-what">{what}</p>
          {ok ? (
            <>
              <p className="claim-min">{c.min_subtotal > 0 ? <>Cukup belanja minimal <b className="num">{money(c.min_subtotal)}</b> di website.</> : <>Tanpa minimal belanja.</>}</p>
              {checkoutEnabled && <ClaimActivate code={c.code} title={title} min={c.min_subtotal} image={img} endsAt={c.ends_at} />}
              <div className="claim-cta">
                {checkoutEnabled
                  ? <a className="btn btn-primary btn-lg" href="/produk"><ShoppingBag size={18} aria-hidden="true" /> Belanja sekarang</a>
                  : null}
                <a className={checkoutEnabled ? 'btn btn-outline btn-lg' : 'btn btn-wa btn-lg'} href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Klaim lewat WhatsApp</a>
              </div>
            </>
          ) : (
            <>
              <p className="claim-min">{STATE_TEXT[c.state as Exclude<ClaimState, 'ok'>]}{c.state === 'not_started' && c.starts_at ? ` Mulai ${fmtDate(c.starts_at)}.` : ''}</p>
              <div className="claim-cta">
                <a className="btn btn-primary btn-lg" href="/produk">Lihat produk <ArrowRight size={18} aria-hidden="true" /></a>
                <a className="btn btn-outline btn-lg" href={waLink(settings)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Chat admin</a>
              </div>
            </>
          )}
        </div>
      </section>

      {ok && checkoutEnabled && (
        <section className="claim-steps" aria-labelledby="claim-how">
          <h2 id="claim-how">Cara klaim</h2>
          <ol>
            <li><span className="claim-no" aria-hidden="true"><ShoppingBag size={20} /></span><b>Pilih produk</b><span>Masukkan tas yang kamu mau ke keranjang.</span></li>
            <li><span className="claim-no" aria-hidden="true"><ShoppingCart size={20} /></span><b>{c.min_subtotal > 0 ? `Belanja min. ${money(c.min_subtotal)}` : 'Cek keranjang'}</b><span>{c.min_subtotal > 0 ? 'Keranjang menunjukkan sisa belanja sampai hadiahnya kebuka.' : 'Hadiah langsung berlaku untuk pesananmu.'}</span></li>
            <li><span className="claim-no" aria-hidden="true"><Truck size={20} /></span><b>Checkout</b><span>{c.kind === 'free_item' ? 'Hadiah otomatis masuk ke pesanan dengan harga Rp 0 dan dikirim bareng pesananmu.' : 'Diskon otomatis terpotong di total pesanan.'}</span></li>
          </ol>
          <ul className="claim-terms">
            {c.min_subtotal > 0 && <li>Minimal belanja dihitung dari harga barang, belum termasuk ongkir.</li>}
            <li>Berlaku untuk pesanan online di website, selama persediaan hadiah masih ada.</li>
            {c.ends_at && <li>Berlaku sampai {fmtDate(c.ends_at)}.</li>}
            <li>Belum punya akun? Daftar gratis saat checkout. Kode tetap tersimpan di HP ini.</li>
          </ul>
        </section>
      )}
    </>
  );
}
