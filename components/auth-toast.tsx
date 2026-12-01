'use client';
import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';

const TEXT: Record<string, { title: string; body: string }> = {
  verified: { title: 'Email berhasil diverifikasi', body: 'Akun kamu sudah aktif dan kamu sudah masuk. Selamat berbelanja!' },
  email: { title: 'Email berhasil diganti', body: 'Mulai sekarang gunakan email baru untuk masuk.' },
  password: { title: 'Password berhasil diganti', body: 'Password baru sudah aktif. Gunakan password ini saat masuk berikutnya.' },
};

/**
 * Notifikasi hasil link email (verifikasi akun, ganti email, reset password).
 * Dibaca dari ?auth=... yang dipasang app/auth/callback, lalu parameter dihapus dari URL
 * supaya tidak muncul lagi saat halaman di-refresh atau dibagikan.
 */
export default function AuthToast() {
  const [kind, setKind] = useState<string | null>(null);
  useEffect(() => {
    const url = new URL(window.location.href);
    const k = url.searchParams.get('auth');
    if (!k || !TEXT[k]) return;
    setKind(k);
    url.searchParams.delete('auth');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    const t = window.setTimeout(() => setKind(null), 9000);
    return () => window.clearTimeout(t);
  }, []);
  if (!kind) return null;
  const m = TEXT[kind];
  return (
    <div className="authtoast" role="status" aria-live="polite">
      <CheckCircle2 size={22} aria-hidden="true" className="authtoast-ic" />
      <div><b>{m.title}</b><span>{m.body}</span></div>
      <button type="button" aria-label="Tutup" onClick={() => setKind(null)}><X size={18} aria-hidden="true" /></button>
    </div>
  );
}
