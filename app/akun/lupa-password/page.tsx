import type { Metadata } from 'next';
import { ForgotForm } from '@/components/auth-forms';
import AuthFrame from '../auth-frame';

export const metadata: Metadata = { title: 'Lupa password' };

export default async function ForgotPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  // e=expired / e=link dipasang app/auth/callback saat link reset dari email gagal dipakai
  const notice = e === 'expired' ? 'Link reset password sudah kedaluwarsa. Masukkan email kamu untuk meminta link baru.'
    : e === 'link' ? 'Link reset password tidak valid atau sudah pernah dipakai. Masukkan email kamu untuk meminta link baru.'
    : undefined;
  return <AuthFrame><ForgotForm notice={notice} /></AuthFrame>;
}
