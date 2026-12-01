'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

/**
 * Tombol chat mengambang + jendela live chat.
 * - CS online  → pengunjung chat langsung di website (dibalas admin dari /admin → Live Chat).
 * - CS offline → ditawarkan WhatsApp (tetap bisa meninggalkan pesan).
 * Pengunjung tidak perlu login: token percakapan disimpan di localStorage dan hanya bisa
 * dipakai lewat fungsi database chat_* (lihat supabase/live-chat.sql).
 */
type Msg = { id: number; sender: 'visitor' | 'admin'; body: string; at: string };
const TOKEN_KEY = 'tje_chat_token';
const NAME_KEY = 'tje_chat_name';
const ready = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

const get = (k: string) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const put = (k: string, v: string) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* diblokir */ } };
const time = (iso: string) => new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(iso));

export default function LiveChat({ waHref }: { waHref: string }) {
  const [open, setOpen] = useState(false);
  const [online, setOnline] = useState<boolean | null>(null);
  const [greeting, setGreeting] = useState('Halo! Ada yang bisa kami bantu?');
  const [token, setToken] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [unread, setUnread] = useState(0);
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [leaveMsg, setLeaveMsg] = useState(false);
  const [unavailable, setUnavailable] = useState(false);   // database chat belum dipasang → hanya WhatsApp
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const lastId = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);
  const sb = useRef<ReturnType<typeof createClient> | null>(null);
  const client = () => (sb.current ??= createClient());

  // Muat token lama + cek status CS sesudah halaman tenang (tidak membebani muat awal)
  useEffect(() => {
    if (!ready) return;
    setToken(get(TOKEN_KEY)); setName(get(NAME_KEY));
    const t = setTimeout(() => { void checkStatus(); }, 2500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkStatus = useCallback(async () => {
    const { data, error } = await client().rpc('chat_status');
    if (error) { setUnavailable(true); setOnline(false); return; }
    const d = data as { online?: boolean; greeting?: string } | null;
    setOnline(!!d?.online);
    if (d?.greeting) setGreeting(d.greeting);
  }, []);

  const fetchNew = useCallback(async (tok: string) => {
    if (!tok) return;
    const { data, error } = await client().rpc('chat_fetch', { p_token: tok, p_after: lastId.current });
    if (error) return;
    const d = data as { found: boolean; messages?: Msg[] };
    if (!d.found) { put(TOKEN_KEY, ''); setToken(''); setMsgs([]); lastId.current = 0; return; }
    const fresh = d.messages ?? [];
    if (fresh.length) {
      lastId.current = fresh[fresh.length - 1].id;
      setMsgs(m => [...m, ...fresh.filter(x => !m.some(y => y.id === x.id))]);
      const fromAdmin = fresh.filter(x => x.sender === 'admin').length;
      if (fromAdmin) setUnread(u => (document.hidden || !openRef.current ? u + fromAdmin : 0));
    }
  }, []);
  const openRef = useRef(false);
  useEffect(() => { openRef.current = open; if (open) setUnread(0); }, [open]);

  // Polling: 3 dtk saat jendela terbuka, 30 dtk saat tertutup (hanya kalau sudah ada percakapan)
  useEffect(() => {
    if (!ready || !token) return;
    void fetchNew(token);
    const iv = setInterval(() => { if (!document.hidden) void fetchNew(token); }, open ? 3000 : 30000);
    return () => clearInterval(iv);
  }, [token, open, fetchNew]);
  // Status CS dicek saat jendela dibuka, lalu tiap 20 dtk selama terbuka & tab terlihat (dulu hanya sekali)
  useEffect(() => {
    if (!open) return;
    void checkStatus();
    const iv = setInterval(() => { if (!document.hidden) void checkStatus(); }, 20000);
    const vis = () => { if (!document.hidden) void checkStatus(); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', vis); };
  }, [open, checkStatus]);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight }); }, [msgs, open]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true); setErr('');
    try {
      if (!token) {
        if (name.trim().length < 2) { setErr('Isi nama kamu dulu.'); return; }
        const { data, error } = await client().rpc('chat_start', { p_name: name.trim(), p_contact: contact.trim(), p_body: body, p_page: location.pathname });
        if (error) { setErr(error.code === 'P0001' ? error.message : 'Chat gagal dikirim. Coba lagi atau lewat WhatsApp.'); return; }
        const tok = (data as { token: string }).token;
        put(TOKEN_KEY, tok); put(NAME_KEY, name.trim()); setToken(tok);
        lastId.current = 0; setMsgs([]);
        await fetchNew(tok);
      } else {
        const { error } = await client().rpc('chat_send', { p_token: token, p_body: body });
        if (error) { setErr(error.code === 'P0001' ? error.message : 'Pesan gagal dikirim. Coba lagi.'); return; }
        await fetchNew(token);
      }
      setText('');
    } finally { setBusy(false); }
  }

  if (!ready) {
    return <a className="wa-fab" href={waHref} target="_blank" rel="noopener noreferrer" aria-label="Chat WhatsApp"><MessageCircle size={22} aria-hidden="true" /><span aria-hidden="true">Chat</span></a>;
  }

  const showForm = !unavailable && (!!token || online || leaveMsg);
  return (
    <>
      <button type="button" className={`wa-fab lc-fab${open ? ' is-open' : ''}`} onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls="livechat" aria-label={open ? 'Tutup chat' : 'Buka chat'}>
        {open ? <X size={22} aria-hidden="true" /> : <MessageCircle size={22} aria-hidden="true" />}
        <span aria-hidden="true">{open ? 'Tutup' : 'Chat'}</span>
        {online && !open && <i className="lc-dot" aria-hidden="true" />}
        {unread > 0 && !open && <b className="lc-badge" aria-label={`${unread} pesan baru`}>{unread}</b>}
      </button>

      {open && (
        <section id="livechat" className="lc-panel" role="dialog" aria-label="Live chat">
          <header className="lc-head">
            <span className="lc-avatar" aria-hidden="true">BB</span>
            <div>
              <b>Bagus-Bagus</b>
              <small>{online === null ? 'Memeriksa status…' : online ? <><i className="lc-on" /> Customer Service online</> : <><i className="lc-off" /> Customer Service sedang offline</>}</small>
            </div>
            <button type="button" className="lc-x" onClick={() => setOpen(false)} aria-label="Tutup chat"><X size={18} /></button>
          </header>

          <div className="lc-body" ref={listRef} aria-live="polite">
            <div className="lc-msg lc-admin"><p>{greeting}</p></div>
            {!showForm && (
              <div className="lc-offline">
                <p>Customer Service kami sedang tidak online. Untuk respon cepat, chat langsung lewat WhatsApp.</p>
                <a className="btn btn-wa btn-block" href={waHref} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Chat via WhatsApp</a>
                {!unavailable && <button type="button" className="linkbtn" onClick={() => setLeaveMsg(true)}>Atau tinggalkan pesan di sini</button>}
              </div>
            )}
            {msgs.map(m => (
              <div key={m.id} className={`lc-msg ${m.sender === 'admin' ? 'lc-admin' : 'lc-me'}`}>
                <p>{m.body}</p><time>{time(m.at)}</time>
              </div>
            ))}
            {token && online === false && (
              <p className="lc-note">Customer Service sedang offline, balasan bisa lebih lama. Butuh cepat? <a href={waHref} target="_blank" rel="noopener noreferrer">WhatsApp</a></p>
            )}
          </div>

          {showForm && (
            <form className="lc-form" onSubmit={send}>
              {!token && (
                <div className="lc-who">
                  <input required minLength={2} maxLength={60} placeholder="Nama kamu" value={name} onChange={e => setName(e.target.value)} autoComplete="name" aria-label="Nama" />
                  <input maxLength={60} placeholder="No. WA / email (opsional)" value={contact} onChange={e => setContact(e.target.value)} autoComplete="tel" aria-label="Nomor WhatsApp atau email" />
                </div>
              )}
              {err && <p className="lc-err" role="alert">{err}</p>}
              <div className="lc-send">
                <textarea rows={1} maxLength={1000} placeholder="Tulis pesan…" value={text} onChange={e => setText(e.target.value)} aria-label="Pesan"
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
                <button type="submit" disabled={busy || !text.trim()} aria-label="Kirim"><Send size={18} /></button>
              </div>
              <a className="lc-wa" href={waHref} target="_blank" rel="noopener noreferrer">Lebih nyaman di WhatsApp?</a>
            </form>
          )}
        </section>
      )}
    </>
  );
}
