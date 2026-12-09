'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/akun', label: 'Ringkasan' },
  { href: '/akun/pesanan', label: 'Pesanan' },
  { href: '/akun/profil', label: 'Profil' },
  { href: '/akun/alamat', label: 'Alamat' },
  { href: '/akun/keamanan', label: 'Keamanan' },
];

/**
 * Account section nav: a sidebar list on desktop, a scrollable tab row on phones.
 * next/link: switching pages is a client-side navigation (prefetched), so the header and sidebar stay put.
 */
export default function AccountNav() {
  const path = usePathname();
  const active = (href: string) => (href === '/akun' ? path === '/akun' : path === href || path.startsWith(`${href}/`));
  return (
    <nav className="akun-nav" aria-label="Menu akun">
      {LINKS.map(l => <Link key={l.href} href={l.href} prefetch aria-current={active(l.href) ? 'page' : undefined}>{l.label}</Link>)}
    </nav>
  );
}

/** Old single-page anchors (/akun#profile-title etc.) now live on their own pages. */
export function LegacyHashRedirect() {
  useEffect(() => {
    const map: Record<string, string> = { '#profile-title': '/akun/profil', '#orders-title': '/akun/pesanan', '#address': '/akun/alamat', '#alamat': '/akun/alamat', '#password': '/akun/keamanan' };
    const to = map[window.location.hash];
    if (to) window.location.replace(to);
  }, []);
  return null;
}
