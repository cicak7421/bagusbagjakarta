import type { Metadata } from 'next';
import { requireCustomer } from '@/lib/account';
import { ProfileForm } from '@/components/account-view';

export const metadata: Metadata = { title: 'Profil' };

export default async function ProfilePage() {
  const { user, profile } = await requireCustomer('/akun/profil');
  return (
    <>
      <header className="akun-head"><h1>Profil</h1><p>Nama dan nomor WhatsApp dipakai untuk mengisi checkout dan menghubungi kamu soal pesanan.</p></header>
      <section className="akun-card">
        <p className="akun-text akun-email">Email login: <b>{user.email}</b></p>
        <ProfileForm userId={user.id} initial={profile} part="profile" />
      </section>
    </>
  );
}
