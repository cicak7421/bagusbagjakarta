import type { Metadata } from 'next';
import { requireCustomer } from '@/lib/account';
import { ProfileForm } from '@/components/account-view';

export const metadata: Metadata = { title: 'Alamat' };

export default async function AddressPage() {
  const { user, profile } = await requireCustomer('/akun/alamat');
  return (
    <>
      <header className="akun-head"><h1>Alamat pengiriman</h1><p>Alamat ini otomatis terisi saat checkout. Kamu tetap bisa mengubahnya per pesanan.</p></header>
      <section className="akun-card"><ProfileForm userId={user.id} initial={profile} part="address" /></section>
    </>
  );
}
