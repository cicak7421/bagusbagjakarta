import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { loadProfileRow, requireSession, toProfile } from '@/lib/account';
import { money } from '@/lib/format';
import { fmtDateTime, normalizeOrder, ORDER_STATUS_LABEL } from '@/lib/orders';
import { LegacyHashRedirect } from '@/components/account-nav';

export const metadata: Metadata = { title: 'Akun saya' };

/** Ringkasan: latest order, default address and profile completeness. */
export default async function AccountHome() {
  const { supabase, user } = await requireSession('/akun');
  // Profile and latest orders in parallel
  const [row, { data, error }] = await Promise.all([
    loadProfileRow(user.id),
    supabase.from('orders').select('order_number,status,payment_status,total,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(3),
  ]);
  const profile = toProfile(row);
  const orders = (data ?? []).map(r => normalizeOrder(r as Record<string, unknown>));
  const first = profile.full_name.split(' ')[0];
  const hasAddress = !!profile.address.trim();
  return (
    <>
      <LegacyHashRedirect />
      <header className="akun-head">
        <h1>{first ? `Halo, ${first}` : 'Akun saya'}</h1>
        <p>Pesanan, data diri, dan alamat pengiriman kamu.</p>
      </header>

      <section className="akun-card" aria-labelledby="h-orders">
        <div className="akun-card-head"><h2 id="h-orders">Pesanan terakhir</h2><Link className="seclink" href="/akun/pesanan">Semua pesanan <ArrowRight size={16} aria-hidden="true" /></Link></div>
        {error ? <p className="akun-empty">Riwayat pesanan belum bisa dimuat. Coba lagi nanti.</p>
          : orders.length === 0 ? <p className="akun-empty">Belum ada pesanan. <a href="/produk">Lihat katalog</a></p>
          : <ul className="akun-orders">{orders.map(o => (
            <li key={o.order_number}><a href={`/akun/pesanan/${o.order_number}`}>
              <span><b className="num">{o.order_number}</b><small>{fmtDateTime(o.created_at)}</small></span>
              <span className="akun-orders-r"><b className="num">{money(o.total)}</b><span className={`badge st-${o.status}`}>{ORDER_STATUS_LABEL[o.status]}</span></span>
            </a></li>
          ))}</ul>}
      </section>

      <div className="akun-grid">
        <section className="akun-card" aria-labelledby="h-addr">
          <div className="akun-card-head"><h2 id="h-addr">Alamat pengiriman</h2><Link className="seclink" href="/akun/alamat">{hasAddress ? 'Ubah' : 'Tambah'}</Link></div>
          {hasAddress ? <p className="akun-text">{profile.address}<br />{[profile.city, profile.postal_code].filter(Boolean).join(' ')}</p> : <p className="akun-empty">Belum ada alamat. Isi sekali, checkout berikutnya terisi otomatis.</p>}
        </section>
        <section className="akun-card" aria-labelledby="h-prof">
          <div className="akun-card-head"><h2 id="h-prof">Data diri</h2><Link className="seclink" href="/akun/profil">Ubah</Link></div>
          <dl className="akun-dl">
            <div><dt>Nama</dt><dd>{profile.full_name || '-'}</dd></div>
            <div><dt>WhatsApp</dt><dd>{profile.phone || '-'}</dd></div>
            <div><dt>Email</dt><dd>{user.email}</dd></div>
          </dl>
        </section>
      </div>
    </>
  );
}
