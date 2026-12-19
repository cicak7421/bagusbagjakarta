import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { Check, CheckCircle2, ChevronRight, MessageCircle, Truck } from 'lucide-react';
import { getSessionUser } from '@/lib/session';
import { getShellData } from '@/lib/data';
import { money } from '@/lib/format';
import { safeUrl } from '@/lib/safe';
import { optimizedSrc } from '@/lib/img';
import { dokuConfigured } from '@/lib/doku';
import { dokuEnabled, MANUAL_BANK_INFO } from '@/lib/payments';
import { fintarEnabledFor, fintarIsTest } from '@/lib/fintar';
import { createAdminClient } from '@/lib/supabase/admin';
import { CopyButton } from '@/components/account-view';
import PayPanel from '@/components/pay-panel';
import { channelFromRef, fintarFee, fintarFromRef, FINTAR_MAX, parseFintarBill } from '@/lib/fees';

import { PICKUP_COURIER } from '@/lib/shipping';
import { BRAND } from '@/lib/site';
import {
  CUSTOMER_ORDER_COLUMNS, fmtDateTime, isOrderNumber, normalizeOrder, ORDER_STATUS_LABEL, ORDER_STEPS, PAYMENT_STATUS_LABEL, ONLINE_PAY_MAX_AMOUNT, variantLabel,
  type OrderItem, type PaymentStatus,
} from '@/lib/orders';

type Props = { params: Promise<{ nomor: string }>; searchParams: Promise<{ baru?: string }> };

/** Warna lencana status pembayaran (tampilan saja). */
const PAY_TONE: Record<PaymentStatus, string> = { unpaid: 'warn', pending: 'warn', paid: 'ok', expired: 'neutral', failed: 'danger', refunded: 'neutral' };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { nomor } = await params;
  return { title: `Pesanan ${isOrderNumber(nomor) ? nomor : ''}`.trim() };
}

export default async function OrderPage({ params, searchParams }: Props) {
  const [{ nomor }, { baru }] = await Promise.all([params, searchParams]);
  if (!isOrderNumber(nomor)) notFound();
  const { supabase, user } = await getSessionUser();
  if (!supabase || !user) redirect(`/akun/masuk?next=${encodeURIComponent(`/akun/pesanan/${nomor}`)}`);

  // RLS memastikan customer hanya bisa membaca pesanannya sendiri; filter user_id mencegah admin membuka pesanan orang di halaman ini
  const { data } = await supabase.from('orders').select(`${CUSTOMER_ORDER_COLUMNS},order_items(*)`).eq('order_number', nomor).eq('user_id', user.id).maybeSingle();
  if (!data) notFound();
  const o = normalizeOrder(data as unknown as Record<string, unknown>);
  const { settings } = await getShellData();

  const stepIndex = ORDER_STEPS.indexOf(o.status);
  const cancelled = o.status === 'cancelled';
  const overLimit = o.total > ONLINE_PAY_MAX_AMOUNT;
  // Fintar live → semua pembeli; Fintar sandbox → hanya akun tes. DOKU hanya kalau DOKU_ENABLED=true. Selain itu transfer manual.
  const fintar = o.payment_method === 'qris' && fintarEnabledFor(user.email) && o.total + fintarFee('fintar_va', o.total) <= FINTAR_MAX;
  const qrisAvailable = o.payment_method === 'qris' && !overLimit && ((dokuConfigured() && dokuEnabled()) || fintar) && !!createAdminClient();
  const waBase = `https://wa.me/${settings.whatsapp_number.replace(/\D/g, '')}?text=`;
  // Ongkir belum tercantum (mis. secret key belum dipasang) → customer minta total final ke admin dulu sebelum transfer
  const shippingSet = o.shipping_cost > 0 || o.courier === PICKUP_COURIER;
  const waText = shippingSet
    ? `Halo ${BRAND}, saya ingin bertanya tentang pesanan ${o.order_number} (total ${money(o.total)}).`
    : `Halo ${BRAND}, saya sudah membuat pesanan ${o.order_number} (subtotal ${money(o.subtotal)}). Mohon info ongkos kirim dan total yang harus ditransfer.`;
  const waHref = waBase + encodeURIComponent(waText);
  const waPaidHref = waBase + encodeURIComponent(`Halo ${BRAND}, saya sudah transfer untuk pesanan ${o.order_number} sebesar ${money(o.total)}. Berikut bukti transfernya:`);
  const addr = [o.shipping_address, o.shipping_city, o.shipping_postal_code].filter(Boolean).join(', ');
  const items = o.order_items ?? [];
  const pcs = items.reduce((a, i) => a + i.qty, 0);
  const paying = o.status === 'pending_payment';
  // Metode bayar tagihan DOKU yang aktif (huruf terakhir nomor tagihan). Dibaca server-side; customer tidak membaca payment_ref langsung.
  const adminDb = paying && qrisAvailable ? createAdminClient() : null;
  const activeRow = adminDb ? (await adminDb.from('orders').select('payment_ref,payment_qr_string').eq('id', o.id).maybeSingle()).data : null;
  const activeRef = activeRow?.payment_ref ?? null;
  // Tagihan Fintar hanya dianggap aktif kalau pembeli ini bayar lewat Fintar; selain itu DOKU
  const activeChannel = fintar ? fintarFromRef(activeRef) : channelFromRef(activeRef);
  // Tagihan Fintar (QR / nomor VA) yang ditampilkan langsung di halaman ini
  const fintarBill = fintar && activeChannel ? parseFintarBill(activeRow?.payment_qr_string) : null;

  return (
    <div className="orderpage">
      <nav className="crumbs" aria-label="Breadcrumb"><a href="/akun/pesanan">Pesanan saya</a><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{o.order_number}</span></nav>
      {baru === '1' && paying && (
        <p className="msg msg--ok" role="status"><CheckCircle2 aria-hidden="true" /><span>Pesanan berhasil dibuat. Selesaikan pembayaran supaya pesanan langsung kami proses.</span></p>
      )}
      <header className="shophead orderhead">
        <div>
          <div className="orderhead-title">
            <h1>Pesanan <span className="num nowrap">{o.order_number}</span></h1>
            <CopyButton value={o.order_number} label="Salin nomor pesanan" />
          </div>
          <p>Dibuat {fmtDateTime(o.created_at)}</p>
        </div>
        <span className={`badge big st-${o.status}`}>{ORDER_STATUS_LABEL[o.status]}</span>
      </header>

      {!cancelled && (
        <ol className="progress" aria-label="Status pesanan">
          {ORDER_STEPS.map((s, i) => (
            <li key={s} className={i < stepIndex ? 'done' : i === stepIndex ? 'now' : ''} aria-current={i === stepIndex ? 'step' : undefined}>
              <span className="pdot" aria-hidden="true">{i < stepIndex ? <Check size={14} /> : i + 1}</span><span className="plabel">{ORDER_STATUS_LABEL[s]}</span>
            </li>
          ))}
        </ol>
      )}

      <div className={paying ? 'ordergrid is-pay' : 'ordergrid'}>
        <div className="ordermain">
          <section className="boxed" aria-labelledby="items-title">
            <h2 id="items-title">Barang <small className="boxed-count num">{items.length} jenis · {pcs.toLocaleString('id-ID')} pcs</small></h2>
            <ul className="lines">
              {items.map(it => (
                <li key={it.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {safeUrl(it.image_url) ? <img src={optimizedSrc(safeUrl(it.image_url), 256)} alt="" width={64} height={64} loading="lazy" /> : <span className="noimg64" />}
                  <span className="ln-main">
                    <b>{it.product_slug ? <a href={`/produk/${it.product_slug}`}>{it.product_name}</a> : it.product_name}</b>
                    {variantLabel(it) && <small>{variantLabel(it)}</small>}
                    {it.is_free_gift
                      ? <small className="num">{it.qty.toLocaleString('id-ID')} pcs · bonus voucher {o.voucher_code ?? ''}</small>
                      : <small className="num">{it.qty.toLocaleString('id-ID')} pcs × {money(it.unit_price)}{priceNote(it)}</small>}
                  </span>
                  <b className="ln-total">{it.is_free_gift ? <span className="ln-gift">Gratis</span> : money(it.line_total)}</b>
                </li>
              ))}
            </ul>
            <dl className="sums">
              <div><dt>Subtotal</dt><dd>{money(o.subtotal)}</dd></div>
              {o.voucher_code && (o.voucher_discount ?? 0) > 0 && <div className="sums-save"><dt>{items.some(i => i.is_free_gift) ? `Bonus voucher ${o.voucher_code}` : `Termasuk hemat voucher ${o.voucher_code}`}</dt><dd>{items.some(i => i.is_free_gift) ? 'Gratis' : `−${money(o.voucher_discount ?? 0)}`}</dd></div>}
              <div><dt>Ongkos kirim{o.courier && o.shipping_cost > 0 ? <small className="sums-sub">{o.courier}</small> : null}</dt><dd>{o.shipping_cost > 0 ? money(o.shipping_cost) : <span className="badge">Dikonfirmasi admin</span>}</dd></div>
              <div className="grand"><dt>Total</dt><dd>{money(o.total)}</dd></div>
            </dl>
          </section>

          <section className="boxed" aria-labelledby="ship-title">
            <h2 id="ship-title">Pengiriman</h2>
            <dl className="infolist">
              <div><dt>Penerima</dt><dd><b>{o.customer_name}</b>{o.company && ` · ${o.company}`}</dd></div>
              <div><dt>Nomor WhatsApp</dt><dd className="num">{o.customer_phone}</dd></div>
              <div><dt>Alamat</dt><dd>{addr}</dd></div>
              {o.notes && <div><dt>Catatan</dt><dd>{o.notes}</dd></div>}
            </dl>
            {(o.courier || o.tracking_number) && (
              <div className="track">
                <Truck size={20} aria-hidden="true" />
                <span className="track-text">{o.courier || 'Kurir'}{o.tracking_number && <> · No. resi <b className="num">{o.tracking_number}</b></>}</span>
                {o.tracking_number && <CopyButton value={o.tracking_number} label="Salin nomor resi" />}
              </div>
            )}
          </section>
        </div>

        <aside className="orderside" aria-label="Pembayaran">
          {paying ? (
            <PayPanel orderNumber={o.order_number} total={o.total} paymentStatus={o.payment_status} qrUrl={o.payment_qr_url} expiresAt={o.payment_expires_at} qrisAvailable={qrisAvailable} overLimit={overLimit} waHref={waHref} waPaidHref={waPaidHref} paymentInfo={MANUAL_BANK_INFO} shippingSet={shippingSet} activeChannel={activeChannel} fintar={fintar} fintarBill={fintarBill} sandbox={fintar && fintarIsTest()} shipping={o.shipping_cost} pickup={o.courier === PICKUP_COURIER} />
          ) : (
            <div className="paypanel">
              <h2>Pembayaran</h2>
              <div className="paytotal"><span>Total</span><b className="num">{money(o.total)}</b></div>
              <p className="paystate">
                <span className={`badge big badge--${PAY_TONE[o.payment_status] ?? 'neutral'}`}>{o.payment_status === 'paid' && <CheckCircle2 size={16} aria-hidden="true" />}{PAYMENT_STATUS_LABEL[o.payment_status]}</span>
                {o.paid_at && <span className="num">{fmtDateTime(o.paid_at)}</span>}
              </p>
              {cancelled && o.payment_status === 'paid' && <p className="paynote">Pesanan dibatalkan setelah dibayar. Admin akan menghubungi kamu soal pengembalian dana.</p>}
              <div className="payfoot"><a href={waHref} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true" /> Butuh bantuan? Chat admin</a></div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

/** Keterangan harga per pcs: diskon grosir dan/atau voucher persen, dari harga awal. */
function priceNote(it: OrderItem) {
  const tags = [(it.discount_percent ?? 0) > 0 ? `diskon grosir ${it.discount_percent}%` : '', (it.voucher_percent ?? 0) > 0 ? `voucher ${it.voucher_percent}%` : ''].filter(Boolean);
  if (!tags.length) return '';
  return it.base_unit_price && it.base_unit_price > it.unit_price ? ` (${tags.join(' + ')} dari ${money(it.base_unit_price)})` : ` (${tags.join(' + ')})`;
}
