'use client';
import { useCallback, useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ArrowRight, RefreshCw } from 'lucide-react';
import type { Product } from '@/lib/types';
import type { OrderStatus } from '@/lib/orders';
import { ORDER_STATUS_LABEL } from '@/lib/orders';
import { LOW_FACTOR, isLowStock, totalStock, type ProductStatusFilter } from '@/components/product-admin';

type Row = { id: string; order_number: string; status: OrderStatus; total: number; created_at: string; customer_name: string | null };
const money = (n: number) => `Rp ${Math.round(n).toLocaleString('id-ID')}`;
const num = (n: number) => n.toLocaleString('id-ID');

/** Start of "today" in WIB (UTC+7), as a timestamp. */
function startOfTodayWib() {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 3600 * 1000);
  return Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate()) - 7 * 3600 * 1000;
}

/**
 * "Ringkasan": the first admin screen. Only real numbers from the orders and products tables
 * (read through the admin's own session, so RLS applies). Each number links to the filtered list.
 */
export default function AdminDashboard({ supabase, products, openOrders, openProducts }: {
  supabase: SupabaseClient; products: Product[];
  openOrders: (f: 'all' | OrderStatus) => void; openProducts: (f: ProductStatusFilter) => void;
}) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setErr('');
    const since = new Date(Date.now() - 30 * 86400 * 1000).toISOString();
    const { data, error } = await supabase.from('orders').select('id,order_number,status,total,created_at,customer_name').gte('created_at', since).order('created_at', { ascending: false }).limit(500);
    if (error) setErr(/orders/.test(error.message) && /exist|schema/i.test(error.message) ? 'Tabel pesanan belum ada di database.' : 'Data pesanan gagal dimuat. Coba muat ulang.');
    else setRows((data ?? []) as Row[]);
    setLoading(false);
  }, [supabase]);
  useEffect(() => { load(); }, [load]);

  const today = startOfTodayWib(), week = today - 6 * 86400 * 1000;
  const live = (rows ?? []).filter(r => r.status !== 'cancelled');
  const tToday = live.filter(r => new Date(r.created_at).getTime() >= today);
  const tWeek = live.filter(r => new Date(r.created_at).getTime() >= week);
  const unpaid = (rows ?? []).filter(r => r.status === 'pending_payment').length;
  const toProcess = (rows ?? []).filter(r => r.status === 'paid' || r.status === 'processing').length;
  const low = products.filter(isLowStock).sort((a, b) => totalStock(a) - totalStock(b));
  const out = products.filter(p => p.is_active && totalStock(p) <= 0).length;

  return (
    <div className="dash">
      <div className="dash-bar">
        <p className="hint">Angka pesanan dihitung dari 30 hari terakhir, tidak termasuk pesanan batal. Waktu WIB.</p>
        <button type="button" className="navadd" onClick={load} disabled={loading}><RefreshCw size={15} className={loading ? 'spinning' : ''} /> Muat ulang</button>
      </div>
      {err && <div className="error" role="alert">{err}</div>}

      <div className="dash-stats">
        <button type="button" className="dash-stat" onClick={() => openOrders('all')}>
          <span>Pesanan hari ini</span><b className="num">{rows ? num(tToday.length) : '…'}</b><small className="num">{rows ? money(tToday.reduce((n, r) => n + r.total, 0)) : ''}</small>
        </button>
        <button type="button" className="dash-stat" onClick={() => openOrders('all')}>
          <span>7 hari terakhir</span><b className="num">{rows ? num(tWeek.length) : '…'}</b><small className="num">{rows ? money(tWeek.reduce((n, r) => n + r.total, 0)) : ''}</small>
        </button>
        <button type="button" className={unpaid ? 'dash-stat warn' : 'dash-stat'} onClick={() => openOrders('pending_payment')}>
          <span>Belum bayar</span><b className="num">{rows ? num(unpaid) : '…'}</b><small>Lihat pesanan <ArrowRight size={13} /></small>
        </button>
        <button type="button" className={toProcess ? 'dash-stat warn' : 'dash-stat'} onClick={() => openOrders('paid')}>
          <span>Perlu diproses / dikirim</span><b className="num">{rows ? num(toProcess) : '…'}</b><small>Lihat pesanan <ArrowRight size={13} /></small>
        </button>
      </div>

      <div className="dash-cols">
        <section className="acard">
          <div className="acard-head"><div><h2>Pesanan terbaru</h2></div></div>
          <div className="acard-body dash-list">
            {!rows ? <p className="hint">Memuat…</p> : rows.length === 0 ? <p className="hint">Belum ada pesanan dalam 30 hari terakhir.</p> : rows.slice(0, 8).map(r => (
              <button type="button" key={r.id} className="dash-row" onClick={() => openOrders(r.status)}>
                <span><b>{r.order_number}</b><small>{r.customer_name || '-'} · {new Date(r.created_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })}</small></span>
                <span className="dash-row-r"><b className="num">{money(r.total)}</b><span className={`badge st-${r.status}`}>{ORDER_STATUS_LABEL[r.status]}</span></span>
              </button>
            ))}
          </div>
        </section>

        <section className="acard">
          <div className="acard-head"><div><h2>Stok menipis</h2><p className="hint">Sisa stok di bawah {LOW_FACTOR}x minimal order.{out > 0 && <> {num(out)} produk tampil sudah habis.</>}</p></div></div>
          <div className="acard-body dash-list">
            {low.length === 0 ? <p className="hint">Tidak ada produk yang stoknya menipis.</p> : low.slice(0, 8).map(p => (
              <button type="button" key={p.id} className="dash-row" onClick={() => openProducts('low')}>
                <span><b>{p.name}</b><small>{[p.sku, p.category].filter(Boolean).join(' · ')}</small></span>
                <span className="dash-row-r"><b className="num">{num(totalStock(p))} pcs</b><small>min. {num(p.min_order)}</small></span>
              </button>
            ))}
            {low.length > 8 && <button type="button" className="navadd" onClick={() => openProducts('low')}>Lihat semua {num(low.length)} produk</button>}
            {out > 0 && <button type="button" className="navadd" onClick={() => openProducts('out')}>Lihat produk stok habis</button>}
          </div>
        </section>
      </div>
    </div>
  );
}
