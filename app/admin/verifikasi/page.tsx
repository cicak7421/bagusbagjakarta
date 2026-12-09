'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

/** Only admin paths are allowed as the destination after the code. */
const safeAdminNext = (v: string | null) => (v && /^\/admin(\/[\w\-./?=&%#]*)?$/.test(v) && !v.startsWith('/admin/verifikasi') ? v : '/admin');

function VerifyForm() {
  const next = safeAdminNext(useSearchParams().get('next'));
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [fails, setFails] = useState(0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const c = code.replace(/\D/g, '');
    if (c.length !== 6) return setErr('Masukkan 6 angka dari aplikasi authenticator.');
    setBusy(true); setErr('');
    const sb = createClient();
    const { data: f } = await sb.auth.mfa.listFactors();
    const factor = f?.totp?.find(x => x.status === 'verified');
    if (!factor) { location.href = next; return; }
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code: c });
    if (error) {
      const n = fails + 1; setFails(n);
      setErr(error.status === 429 ? 'Terlalu banyak percobaan. Tunggu beberapa menit.' : 'Kode salah atau sudah kedaluwarsa. Coba kode terbaru.');
      if (n >= 3) await new Promise(r => setTimeout(r, Math.min(n, 6) * 1000));
      setBusy(false); setCode('');
      return;
    }
    location.href = next;
  }

  return (
    <main className="adminlogin"><div className="loginbox">
      <div className="brand">{/* eslint-disable-next-line @next/next/no-img-element */}<img className="brandmark brandmark--img" src="/icon.svg" alt="" /><span>Bagus-Bagus <b>Admin</b></span></div>
      <h1>Kode verifikasi</h1>
      <p>Buka aplikasi authenticator di HP kamu (Google Authenticator, Authy, atau sejenisnya), lalu masukkan 6 angka untuk Bagus-Bagus.</p>
      <form onSubmit={submit}>
        <label>Kode 6 angka<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]*" maxLength={7} autoFocus required value={code} onChange={e => setCode(e.target.value)} placeholder="123456" /></label>
        {err && <div className="error" role="alert">{err}</div>}
        <button className="primary full" disabled={busy}>{busy ? 'Memeriksa…' : 'Masuk ke Panel'}</button>
      </form>
      <p className="hint mfa-alt"><button type="button" className="linkbtn" onClick={async () => { await createClient().auth.signOut(); location.href = '/admin/login'; }}>Keluar dan masuk dengan akun lain</button></p>
    </div></main>
  );
}
export default function VerifyPage() { return <Suspense><VerifyForm /></Suspense>; }
