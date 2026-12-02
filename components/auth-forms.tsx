'use client';
import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, Info, MailCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { safeNext } from '@/lib/orders';
import { cleanUsername, usernameProblem } from '@/lib/username';

const MIN_PASSWORD = 8;

/** Ubah error Supabase Auth jadi kalimat yang jelas, tanpa membocorkan apakah sebuah email terdaftar. */
function authError(e: { message?: string; status?: number; code?: string } | null, fallback: string) {
  const m = (e?.message || '').toLowerCase();
  if (e?.status === 429 || m.includes('rate limit')) return 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.';
  if (m.includes('email not confirmed')) return 'Email belum diverifikasi. Buka link verifikasi yang kami kirim ke email kamu.';
  if (e?.code === 'email_address_invalid' || (m.includes('email') && m.includes('invalid'))) return 'Alamat email tidak valid. Periksa lagi penulisannya.';
  if (m.includes('signups not allowed') || m.includes('signup is disabled')) return 'Pendaftaran akun sedang ditutup. Silakan hubungi admin lewat WhatsApp.';
  if (m.includes('different from the old')) return 'Password baru harus berbeda dari password lama.';
  if (m.includes('already registered')) return 'Email ini sudah terdaftar. Silakan masuk, atau pakai "Lupa password".';
  if (m.includes('weak') || m.includes('password should')) return `Password terlalu lemah. Pakai minimal ${MIN_PASSWORD} karakter, gabungan huruf dan angka.`;
  if (m.includes('failed to fetch') || m.includes('network')) return 'Tidak bisa terhubung ke server. Cek koneksi internet lalu coba lagi.';
  return fallback;
}

/** Kolom kanan halaman masuk/daftar/lupa/reset. Kolom kiri (manfaat akun) dipasang oleh app/akun/auth-frame.tsx. */
function Shell({ title, lead, icon, children }: { title: string; lead: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="authform">
      {icon}
      <h1>{title}</h1>
      <p className="authlead">{lead}</p>
      <p className="authperks only-sm">Pantau pesanan · alamat tersimpan · riwayat pesanan</p>
      {children}
    </div>
  );
}

/** Tombol kirim ulang email verifikasi pendaftaran, selalu memberi info berhasil/gagal. */
function ResendVerify({ email, next }: { email: string; next: string }) {
  const [state, setState] = useState<'idle' | 'loading' | 'ok' | 'err'>('idle');
  const [msg, setMsg] = useState('');
  async function resend() {
    if (state === 'loading' || !email) return;
    setState('loading');
    const { error } = await createClient().auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
    if (error) { setState('err'); setMsg(authError(error, 'Gagal mengirim ulang email verifikasi. Coba lagi sebentar lagi.')); return; }
    setState('ok'); setMsg(`Link verifikasi baru sudah dikirim ke ${email}. Cek inbox dan folder spam.`);
  }
  return (
    <div className="resend">
      {state === 'ok' ? <p className="msg msg--ok" role="status"><CheckCircle2 aria-hidden="true" /><span>{msg}</span></p>
        : state === 'err' ? <p className="msg msg--danger" role="alert"><AlertCircle aria-hidden="true" /><span>{msg}</span></p> : null}
      {state !== 'ok' && <button type="button" className="btn btn-outline btn-block" onClick={resend} disabled={state === 'loading'}>{state === 'loading' ? 'Mengirim…' : 'Kirim ulang email verifikasi'}</button>}
    </div>
  );
}

const ErrorMsg = ({ text }: { text: string }) => (text ? <p className="msg msg--danger" role="alert"><AlertCircle aria-hidden="true" /><span>{text}</span></p> : null);

/** Kolom password dengan tombol tampilkan/sembunyikan. `link` (mis. "Lupa password?") tampil sejajar label. */
function PasswordField({ id, label, hint, link, ...input }: { id: string; label: string; hint?: string; link?: React.ReactNode } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'>) {
  const [show, setShow] = useState(false);
  return (
    <div className="field field--pw">
      <label htmlFor={id}>{label}</label>
      <span className="pwfield">
        <input id={id} type={show ? 'text' : 'password'} aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
        <button type="button" className="btn btn-icon btn-icon--bare" aria-pressed={show} aria-label="Tampilkan password" onClick={() => setShow(s => !s)}>
          {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </span>
      {link}
      {hint && <small className="hintline" id={`${id}-hint`}>{hint}</small>}
    </div>
  );
}

export function LoginForm({ next, notice, noticeTone = 'info' }: { next?: string; notice?: string; noticeTone?: 'info' | 'danger' }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [unconfirmed, setUnconfirmed] = useState('');
  const [loading, setLoading] = useState(false);
  const target = safeNext(next);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true); setErr(''); setUnconfirmed('');
    const id = email.trim();
    // Tanpa "@" = username: dicocokkan & login di server (email pemiliknya tidak dikirim ke browser)
    if (!id.includes('@')) {
      try {
        const res = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: id, password }) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) { setErr(j.error || 'Username/email atau password salah.'); setLoading(false); return; }
        location.href = target; return;
      } catch { setErr('Tidak bisa terhubung ke server. Cek koneksi internet lalu coba lagi.'); setLoading(false); return; }
    }
    const { error } = await createClient().auth.signInWithPassword({ email: id, password });
    if (error) {
      setErr(authError(error, 'Username/email atau password salah.'));
      if (/email not confirmed/i.test(error.message || '')) setUnconfirmed(email.trim());
      setLoading(false); return;
    }
    location.href = target;
  }
  return (
    <Shell title="Masuk" lead="Masuk untuk checkout dan melihat status pesanan kamu.">
      {notice && (noticeTone === 'danger'
        ? <p className="msg msg--danger" role="alert"><AlertCircle aria-hidden="true" /><span>{notice}</span></p>
        : <p className="msg" role="status"><Info aria-hidden="true" /><span>{notice}</span></p>)}
      <form onSubmit={submit} className="form">
        <label>Email atau username<input type="text" required autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="nama@email.com atau username" value={email} onChange={e => setEmail(e.target.value)} /></label>
        <PasswordField id="login-password" label="Password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)}
          link={<a className="field-link" href="/akun/lupa-password">Lupa password?</a>} />
        <ErrorMsg text={err} />
        {unconfirmed && <ResendVerify email={unconfirmed} next={target} />}
        <button className="btn btn-primary btn-lg btn-block" disabled={loading}>{loading ? 'Memproses…' : 'Masuk'} <ArrowRight size={18} aria-hidden="true" /></button>
      </form>
      <p className="authalt">Belum punya akun? <a href={`/akun/daftar?next=${encodeURIComponent(target)}`}>Daftar gratis</a></p>
    </Shell>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [f, setF] = useState({ name: '', username: '', phone: '', email: '', password: '' });
  const uname = useUsernameCheck(f.username);
  const [agree, setAgree] = useState(false);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const target = safeNext(next);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    const phone = f.phone.replace(/[^\d+]/g, '');
    if (f.name.trim().length < 3) return setErr('Nama lengkap wajib diisi.');
    const uProblem = usernameProblem(f.username);
    if (uProblem) return setErr(uProblem);
    if (uname.state === 'taken') return setErr('Username sudah dipakai. Coba yang lain.');
    if (!/^\+?\d{8,15}$/.test(phone)) return setErr('Nomor WhatsApp tidak valid. Contoh: 081234567890');
    if (f.password.length < MIN_PASSWORD) return setErr(`Password minimal ${MIN_PASSWORD} karakter.`);
    if (!agree) return setErr('Centang persetujuan syarat & ketentuan dulu.');
    setLoading(true); setErr('');
    const { data, error } = await createClient().auth.signUp({
      email: f.email.trim(), password: f.password,
      options: { data: { full_name: f.name.trim().slice(0, 80), phone, username: f.username }, emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(target)}` },
    });
    if (error) { setErr(authError(error, 'Pendaftaran gagal. Periksa data kamu lalu coba lagi.')); setLoading(false); return; }
    // Supabase tidak mengirim error untuk email yang sudah terdaftar; tandanya: user tanpa identities
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      setErr('Email ini sudah terdaftar. Silakan masuk, atau pakai "Lupa password" kalau lupa password-nya.'); setLoading(false); return;
    }
    if (data.session) { location.href = target + (target.includes('?') ? '&' : '?') + 'auth=verified'; return; }
    setSent(true); setLoading(false);
  }
  if (sent) return (
    <Shell icon={<MailCheck className="authicon" size={40} aria-hidden="true" />} title="Cek email kamu" lead={`Kami mengirim link verifikasi ke ${f.email.trim()}. Klik link itu untuk mengaktifkan akun, lalu masuk.`}>
      <p className="msg msg--ok" role="status"><CheckCircle2 aria-hidden="true" /><span>Pendaftaran berhasil. Satu langkah lagi: verifikasi email kamu.</span></p>
      <a className="btn btn-primary btn-block" href="/akun/masuk">Ke halaman masuk</a>
      <ResendVerify email={f.email.trim()} next={target} />
      <p className="authalt">Tidak ada email masuk dalam beberapa menit? Cek folder spam/promosi, lalu klik “Kirim ulang email verifikasi”.</p>
    </Shell>
  );
  return (
    <Shell title="Daftar akun" lead="Buat akun untuk checkout lebih cepat dan memantau pesanan.">
      <form onSubmit={submit} className="form">
        <label>Nama lengkap<input required autoComplete="name" maxLength={80} value={f.name} onChange={set('name')} /></label>
        <label><span>Username <span className="opt-tag">(untuk login)</span></span><input required autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} placeholder="mis. tokobunga.jkt" value={f.username} onChange={e => setF({ ...f, username: cleanUsername(e.target.value) })} />
          <UsernameHint u={f.username} state={uname.state} /></label>
        <label>Nomor WhatsApp<input required type="tel" autoComplete="tel" inputMode="tel" maxLength={20} placeholder="081234567890" value={f.phone} onChange={set('phone')} /></label>
        <label>Email<input required type="email" autoComplete="email" inputMode="email" value={f.email} onChange={set('email')} /></label>
        <PasswordField id="register-password" label="Password" hint={`Minimal ${MIN_PASSWORD} karakter.`} required autoComplete="new-password" minLength={MIN_PASSWORD} value={f.password} onChange={set('password')} />
        <label className="agree"><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} /><span>Saya setuju dengan <a href="/syarat-ketentuan" target="_blank">Syarat &amp; Ketentuan</a> dan <a href="/kebijakan-privasi" target="_blank">Kebijakan Privasi</a>.</span></label>
        <ErrorMsg text={err} />
        <button className="btn btn-primary btn-lg btn-block" disabled={loading}>{loading ? 'Memproses…' : 'Daftar'} <ArrowRight size={18} aria-hidden="true" /></button>
      </form>
      <p className="authalt">Sudah punya akun? <a href={`/akun/masuk?next=${encodeURIComponent(target)}`}>Masuk</a></p>
    </Shell>
  );
}

export function ForgotForm({ notice }: { notice?: string }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true); setErr('');
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/auth/callback?next=/akun/reset-password` });
    setLoading(false);
    // Pesan sukses sama untuk email terdaftar atau tidak (tidak membocorkan data); error teknis tetap ditampilkan
    if (error) return setErr(authError(error, 'Gagal mengirim link reset. Coba lagi beberapa saat lagi.'));
    setSent(true);
  }
  return (
    <Shell title="Lupa password" lead="Masukkan email akun kamu. Kami kirim link untuk membuat password baru.">
      {!sent && notice && <p className="msg msg--danger" role="alert"><AlertCircle aria-hidden="true" /><span>{notice}</span></p>}
      {sent ? <>
        <p className="msg msg--ok" role="status"><CheckCircle2 aria-hidden="true" /><span>Berhasil! Kalau <b>{email.trim()}</b> terdaftar, link reset password sudah dikirim. Cek inbox dan folder spam, link berlaku 1 jam.</span></p>
        <button type="button" className="btn btn-outline btn-block" onClick={() => setSent(false)}>Kirim ulang / ganti email</button>
      </> : (
        <form onSubmit={submit} className="form">
          <label>Email<input type="email" required autoComplete="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
          <ErrorMsg text={err} />
          <button className="btn btn-primary btn-lg btn-block" disabled={loading}>{loading ? 'Mengirim…' : 'Kirim link reset'}</button>
        </form>
      )}
      <p className="authalt"><a className="backlink" href="/akun/masuk"><ArrowLeft size={16} aria-hidden="true" /> Kembali ke halaman masuk</a></p>
    </Shell>
  );
}

export function ResetForm({ email }: { email?: string }) {
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    if (password.length < MIN_PASSWORD) return setErr(`Password minimal ${MIN_PASSWORD} karakter.`);
    setLoading(true); setErr('');
    const { error } = await createClient().auth.updateUser({ password });
    if (error) { setErr(authError(error, 'Gagal menyimpan password. Buka lagi link reset dari email kamu.')); setLoading(false); return; }
    location.href = '/akun?auth=password';
  }
  return (
    <Shell title="Password baru" lead="Buat password baru untuk akun kamu.">
      <p className="msg msg--ok" role="status"><CheckCircle2 aria-hidden="true" /><span>Link reset valid{email ? <> untuk <b>{email}</b></> : null}. Silakan buat password baru.</span></p>
      <form onSubmit={submit} className="form">
        <PasswordField id="reset-password" label="Password baru" hint={`Minimal ${MIN_PASSWORD} karakter.`} required autoComplete="new-password" minLength={MIN_PASSWORD} value={password} onChange={e => setPassword(e.target.value)} />
        <ErrorMsg text={err} />
        <button className="btn btn-primary btn-lg btn-block" disabled={loading}>{loading ? 'Menyimpan…' : 'Simpan password'}</button>
      </form>
    </Shell>
  );
}

/** Cek ketersediaan username (debounce). state: idle | checking | ok | taken | invalid | off (fitur belum aktif di database). */
export function useUsernameCheck(u: string, current = '') {
  const [state, setState] = useState<'idle' | 'checking' | 'ok' | 'taken' | 'invalid' | 'off'>('idle');
  useEffect(() => {
    if (!u || u === current) { setState('idle'); return; }
    if (usernameProblem(u)) { setState('invalid'); return; }
    setState('checking');
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const j = await (await fetch(`/api/auth/username?u=${encodeURIComponent(u)}`, { signal: ctl.signal })).json();
        setState(!j.supported ? 'off' : j.available ? 'ok' : 'taken');
      } catch { /* dibatalkan / offline */ }
    }, 400);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [u, current]);
  return { state };
}

export function UsernameHint({ u, state }: { u: string; state: ReturnType<typeof useUsernameCheck>['state'] }) {
  if (!u) return <small className="field-hint">Huruf kecil, angka, titik, atau garis bawah. 3–20 karakter.</small>;
  if (state === 'invalid') return <small className="field-hint field-hint--bad">{usernameProblem(u)}</small>;
  if (state === 'checking') return <small className="field-hint">Mengecek…</small>;
  if (state === 'taken') return <small className="field-hint field-hint--bad">Username sudah dipakai.</small>;
  if (state === 'ok') return <small className="field-hint field-hint--ok">Username tersedia.</small>;
  return <small className="field-hint">Huruf kecil, angka, titik, atau garis bawah. 3–20 karakter.</small>;
}
