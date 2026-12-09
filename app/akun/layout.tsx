import type { Metadata } from 'next';
import { getShellData } from '@/lib/data';
import { StoreShell } from '@/components/site-chrome';

// Judul berupa objek supaya pola "… | Bagus-Bagus" dari app/layout.tsx tetap berlaku untuk halaman di bawah /akun
// (judul layout berupa string memutus template untuk halaman anaknya).
export const metadata: Metadata = { title: { default: 'Akun saya', template: '%s | Bagus-Bagus' }, robots: { index: false, follow: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  // Cached public data for the header/footer (see lib/data.ts getShellData); per-user data is loaded by each page.
  const { settings, moq } = await getShellData();
  return (
    <StoreShell settings={settings} checkout moq={moq} motion={false}>
      <main id="konten" className="container container--form flowpage">{children}</main>
    </StoreShell>
  );
}
