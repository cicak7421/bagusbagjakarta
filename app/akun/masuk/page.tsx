import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/auth-forms';
import { getSessionUser } from '@/lib/session';
import { safeNext } from '@/lib/orders';
import AuthFrame from '../auth-frame';

export const metadata: Metadata = { title: 'Masuk' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; e?: string }> }) {
  const { next, e } = await searchParams;
  const { user } = await getSessionUser();
  if (user) redirect(safeNext(next));
  // e=expired / e=link dipasang app/auth/callback saat link dari email gagal dipakai
  const failed = e === 'expired' || e === 'link';
  const notice = e === 'expired' ? 'Verifikasi gagal: link sudah kedaluwarsa. Coba masuk dengan email dan password kamu. Kalau akun belum aktif, kami akan menawarkan kirim ulang link verifikasi.'
    : e === 'link' ? 'Verifikasi gagal: link tidak valid atau sudah pernah dipakai. Kalau akun kamu sudah aktif, silakan langsung masuk. Kalau belum, masuk untuk mengirim ulang link verifikasi.'
    : safeNext(next).startsWith('/checkout') ? 'Masuk dulu untuk melanjutkan checkout. Keranjang kamu tetap tersimpan.'
    : undefined;
  return <AuthFrame><LoginForm next={next} notice={notice} noticeTone={failed ? 'danger' : 'info'} /></AuthFrame>;
}
