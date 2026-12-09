'use client';
import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

type Factor = { id: string; friendly_name?: string; status: string; created_at: string };
type Enroll = { id: string; qr: string; secret: string };

/**
 * Admin two-step login setup: enrol an authenticator app (TOTP) by scanning a QR code,
 * see the active one, and remove it only after entering a current code.
 */
export default function AdminSecurityPage() {
  const [sb] = useState(() => createClient());
  const [factor, setFactor] = useState<Factor | null | undefined>(undefined);
  const [enroll, setEnroll] = useState<Enroll | null>(null);
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await sb.auth.mfa.listFactors();
    if (error) { setMsg({ ok: false, text: 'Status verifikasi gagal dimuat. Muat ulang halaman.' }); return; }
    setFactor((data?.totp?.find(f => f.status === 'verified') as Factor | undefined) ?? null);
  }, [sb]);
  useEffect(() => { load(); }, [load]);

  async function start() {
    if (busy) return;
    setBusy(true); setMsg(null);
    // Remove leftovers from an earlier, unfinished setup before starting a new one
    const { data } = await sb.auth.mfa.listFactors();
    for (const f of data?.all ?? []) if (f.status !== 'verified') await sb.auth.mfa.unenroll({ factorId: f.id });
    const { data: e, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Admin BagusBag ${new Date().toISOString().slice(0, 10)}` });
    setBusy(false);
    if (error || !e) return setMsg({ ok: false, text: 'Gagal membuat QR code. Pastikan MFA (TOTP) aktif di Supabase, lalu coba lagi.' });
    setEnroll({ id: e.id, qr: e.totp.qr_code, secret: e.totp.secret });
  }

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !enroll) return;
    const c = code.replace(/\D/g, '');
    if (c.length !== 6) return setMsg({ ok: false, text: 'Masukkan 6 angka dari aplikasi authenticator.' });
    setBusy(true); setMsg(null);
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: enroll.id, code: c });
    setBusy(false); setCode('');
    if (error) return setMsg({ ok: false, text: 'Kode salah atau sudah kedaluwarsa. Masukkan kode terbaru dari aplikasi.' });
    setEnroll(null);
    setMsg({ ok: true, text: 'Verifikasi 2 langkah aktif. Mulai sekarang login admin akan meminta kode dari aplikasi ini.' });
    load();
  }

  async function remove(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !factor) return;
    const c = code.replace(/\D/g, '');
    if (c.length !== 6) return setMsg({ ok: false, text: 'Masukkan kode terbaru untuk mengonfirmasi.' });
    if (!window.confirm('Matikan verifikasi 2 langkah? Login admin hanya akan memakai password.')) return;
    setBusy(true); setMsg(null);
    const v = await sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code: c });
    if (v.error) { setBusy(false); setCode(''); return setMsg({ ok: false, text: 'Kode salah. Verifikasi 2 langkah tidak dimatikan.' }); }
    const { error } = await sb.auth.mfa.unenroll({ factorId: factor.id });
    setBusy(false); setCode(''); setRemoving(false);
    if (error) return setMsg({ ok: false, text: 'Gagal mematikan. Coba lagi.' });
    setMsg({ ok: true, text: 'Verifikasi 2 langkah dimatikan.' });
    load();
  }

  return (
    <main className="admin-sec">
      <a className="admin-sec-back" href="/admin">← Kembali ke panel</a>
      <h1>Keamanan login admin</h1>
      <p className="hint">Verifikasi 2 langkah: setelah password, login admin meminta kode 6 angka dari aplikasi di HP. Password yang bocor saja tidak cukup untuk masuk.</p>

      <section className="acard"><div className="acard-body">
        {factor === undefined ? <p className="hint">Memuat…</p> : factor ? (
          <>
            <p className="mfa-on"><b>Aktif</b> sejak {new Date(factor.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}{factor.friendly_name ? ` (${factor.friendly_name})` : ''}.</p>
            {!removing ? <button type="button" className="navadd dangerbtn" onClick={() => { setRemoving(true); setMsg(null); }}>Matikan verifikasi 2 langkah</button> : (
              <form onSubmit={remove} className="mfa-form">
                <label className="afield"><span className="afield-l">Kode terbaru dari aplikasi</span><input inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={e => setCode(e.target.value)} placeholder="123456" /></label>
                <div className="abtns"><button className="navadd dangerbtn" disabled={busy}>{busy ? 'Memeriksa…' : 'Ya, matikan'}</button><button type="button" className="navadd" onClick={() => setRemoving(false)}>Batal</button></div>
              </form>
            )}
          </>
        ) : !enroll ? (
          <>
            <ol className="mfa-steps">
              <li>Pasang aplikasi <b>Google Authenticator</b> atau <b>Authy</b> di HP.</li>
              <li>Klik tombol di bawah, lalu scan QR code yang muncul.</li>
              <li>Masukkan 6 angka yang tampil di aplikasi.</li>
            </ol>
            <button type="button" className="primary" onClick={start} disabled={busy}>{busy ? 'Menyiapkan…' : 'Pasang verifikasi 2 langkah'}</button>
          </>
        ) : (
          <form onSubmit={confirm} className="mfa-form">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="mfa-qr" src={enroll.qr} alt="QR code untuk aplikasi authenticator" width={200} height={200} />
            <p className="hint">Tidak bisa scan? Masukkan kode ini secara manual di aplikasi: <code className="mfa-secret">{enroll.secret}</code></p>
            <label className="afield"><span className="afield-l">Kode 6 angka dari aplikasi</span><input inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus value={code} onChange={e => setCode(e.target.value)} placeholder="123456" /></label>
            <div className="abtns"><button className="primary" disabled={busy}>{busy ? 'Memeriksa…' : 'Aktifkan'}</button><button type="button" className="navadd" onClick={() => setEnroll(null)}>Batal</button></div>
          </form>
        )}
        {msg && <div className={msg.ok ? 'saved' : 'error'} role="status">{msg.text}</div>}
      </div></section>
    </main>
  );
}
