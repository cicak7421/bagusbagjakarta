import type { Metadata } from 'next';
import { ArrowRight, ChevronRight, Info, Package } from 'lucide-react';
import { requireCustomer } from '@/lib/account';
import { money } from '@/lib/format';
import { categories } from '@/lib/categories';
import { fmtDateTime, normalizeOrder, ORDER_STATUS_LABEL } from '@/lib/orders';
import { EmptyArt } from '@/components/site-chrome';

export const metadata: Metadata = { title: 'Pesanan' };
const num = (n: number) => n.toLocaleString('id-ID');

export default async function OrdersPage() {
  const { supabase, user } = await requireCustomer('/akun/pesanan');
  const o = await supabase.from('orders').select('order_number,status,payment_status,total,created_at,order_items(product_name,qty)').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50);
  const orders = (o.data ?? []).map(r => normalizeOrder(r as Record<string, unknown>));
  const notReady = !!o.error;
  return (
    <>
      <header className="akun-head"><h1>Pesanan saya</h1><p>Status, pembayaran, dan pengiriman setiap pesanan.</p></header>
      <section className="akun-card akun-card--flush">
        {notReady ? <p className="msg" role="status"><Info aria-hidden="true" /><span>Riwayat pesanan belum tersedia. Silakan coba lagi nanti.</span></p>
              : orders.length === 0 ? (
                <div className="emptystate">
                  <EmptyArt />
                  <h3 className="emptystate-title">Belum ada pesanan</h3>
                  <p>Pesanan yang kamu buat akan tampil di sini, lengkap dengan statusnya.</p>
                  <a className="btn btn-primary" href="/produk">Lihat katalog <ArrowRight size={18} aria-hidden="true" /></a>
                  <div className="chips" aria-label="Kategori">
                    {Object.entries(categories).map(([slug, c]) => <a key={slug} className="chip" href={`/kategori/${slug}`}>{c.name}</a>)}
                  </div>
                </div>
              ) : (
                <ul className="orderlist">
                  {orders.map(x => {
                    const items = x.order_items ?? [];
                    const pcs = items.reduce((a, i) => a + i.qty, 0);
                    return (
                      <li key={x.order_number}>
                        <a href={`/akun/pesanan/${x.order_number}`}>
                          <Package className="ol-ico" size={20} aria-hidden="true" />
                          <span className="ol-main">
                            <b className="num">{x.order_number}</b>
                            <small>{fmtDateTime(x.created_at)}</small>
                            {items.length > 0 && <span className="ol-count num">{items.length} jenis barang · {num(pcs)} pcs</span>}
                            {items.length > 0 && <small className="ol-items">{items.map(i => i.product_name).join(', ')}</small>}
                          </span>
                          <span className="ol-side">
                            <b className="num">{money(x.total)}</b>
                            <span className={`badge st-${x.status}`}>{ORDER_STATUS_LABEL[x.status]}</span>
                            {x.status === 'pending_payment' && <span className="linkbtn ol-pay">Bayar sekarang</span>}
                          </span>
                          <ChevronRight className="ol-chev" size={18} aria-hidden="true" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
      </section>
    </>
  );
}
