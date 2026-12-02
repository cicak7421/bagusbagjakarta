'use client';
import { useEffect, useState } from 'react';
import { ShoppingBag, User } from 'lucide-react';
import { useCart } from '@/lib/cart';
import { createClient } from '@/lib/supabase/client';

type Who = { name: string } | null | undefined; // undefined = sedang dicek, null = belum login

/** Nama panggilan dari profil pendaftaran (kata pertama nama lengkap), cadangan: username / awal email. */
function shortName(meta: Record<string, unknown> | undefined, email?: string) {
  const full = typeof meta?.full_name === 'string' ? meta.full_name.trim() : '';
  const first = full.split(/\s+/)[0] || (typeof meta?.username === 'string' ? meta.username : '') || (email ?? '').split('@')[0];
  return first.slice(0, 14) || 'Akun';
}

/**
 * Ikon akun + keranjang di header. Status login & jumlah keranjang dibaca dari browser, jadi halaman tetap bisa di-cache.
 * Belum login: "Masuk / Daftar". Sudah login: inisial + "Halo, Nama" (link ke Akun saya).
 * Desktop: ikon + label kecil di bawahnya. HP: ikon saja (label disembunyikan lewat CSS), titik hijau = sudah login.
 */
export default function HeaderActions() {
  const count = useCart().length;
  const [who, setWho] = useState<Who>(undefined);

  useEffect(() => {
    let alive = true;
    let unsub: (() => void) | undefined;
    try {
      const sb = createClient();
      const apply = (u: { user_metadata?: Record<string, unknown>; email?: string } | null | undefined) => { if (alive) setWho(u ? { name: shortName(u.user_metadata, u.email) } : null); };
      sb.auth.getSession().then(({ data }) => apply(data.session?.user)).catch(() => alive && setWho(null));
      const { data } = sb.auth.onAuthStateChange((_e, session) => apply(session?.user));
      unsub = () => data.subscription.unsubscribe();
    } catch { setWho(null); }
    return () => { alive = false; unsub?.(); };
  }, []);

  return (
    <div className="hactions">
      {who ? (
        <a className="hbtn hbtn--in" href="/akun" aria-label={`Akun saya (${who.name})`} title="Akun & pesanan saya">
          <span className="havatar" aria-hidden="true">{who.name.charAt(0).toUpperCase()}</span>
          <span className="hbtn-label" aria-hidden="true">Halo, {who.name}</span>
        </a>
      ) : (
        <a className={who === null ? 'hbtn hbtn--out' : 'hbtn'} href={who === null ? '/akun/masuk' : '/akun'} aria-label={who === null ? 'Masuk atau daftar akun' : 'Akun saya'}>
          <User size={20} aria-hidden="true" />
          <span className="hbtn-label" aria-hidden="true">{who === null ? 'Masuk / Daftar' : 'Akun'}</span>
        </a>
      )}
      <a className="hbtn" href="/keranjang" aria-label={count ? `Keranjang, ${count} barang` : 'Keranjang'}>
        <ShoppingBag size={20} aria-hidden="true" />
        <span className="hbtn-label" aria-hidden="true">Keranjang</span>
        {count > 0 && <span className="hbadge" aria-hidden="true">{count > 99 ? '99+' : count}</span>}
      </a>
    </div>
  );
}
