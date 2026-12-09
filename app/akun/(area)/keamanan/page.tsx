import type { Metadata } from 'next';
import { requireCustomer } from '@/lib/account';
import { PasswordForm } from '@/components/account-view';

export const metadata: Metadata = { title: 'Keamanan' };

export default async function SecurityPage() {
  const { user } = await requireCustomer('/akun/keamanan');
  return (
    <>
      <header className="akun-head"><h1>Keamanan</h1><p>Ganti password akun. Lupa password lama? <a href="/akun/lupa-password">Kirim link reset ke email</a>.</p></header>
      <section className="akun-card"><PasswordForm email={user.email ?? ''} /></section>
    </>
  );
}
