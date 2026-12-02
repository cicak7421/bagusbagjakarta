'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Bell, BellOff, CheckCheck, Clock, MessageCircle, Monitor, MessagesSquare, Send, Trash2 } from 'lucide-react';

type Notify = (text: string, kind?: 'success' | 'error' | 'info') => void;
type Thread = { id: string; visitor_name: string; visitor_contact: string; page_url: string; status: 'open' | 'closed'; unread_admin: number; last_message: string; last_message_at: string; created_at: string };
type Msg = { id: number; thread_id: string; sender: 'visitor' | 'admin'; body: string; created_at: string };

const HEARTBEAT_MS = 20_000;
const STATUS_MS = 15_000;
const POLL_MS = 3_000;
const fmt = (iso: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(iso));
const waNumber = (s: string) => { const d = s.replace(/\D/g, ''); return d.length >= 9 ? (d.startsWith('0') ? `62${d.slice(1)}` : d) : ''; };

/** Bunyi "ding" pendek tanpa file audio. */
function ding() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx(); const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.value = 880; g.gain.setValueAtTime(0.15, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.4);
  } catch { /* audio diblokir */ }
}

/**
 * Inbox Live Chat untuk admin/CS. Butuh supabase/live-chat.sql.
 * - Sakelar "Online": selama ON dan tab browser ini terbuka, pengunjung melihat CS online (detak tiap 20 dtk).
 *   Komponen ini tetap terpasang walau admin membuka menu lain (lihat admin-panel.tsx), jadi detak tidak putus.
 * - Pesan baru dicek tiap 3 detik; ada bunyi + notifikasi browser saat pesan pengunjung masuk.
 */
export default function ChatAdmin({ supabase, notify, active = true }: { supabase: SupabaseClient; notify: Notify; active?: boolean }) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [online, setOnline] = useState(false);
  const [greeting, setGreeting] = useState('');
  const [reply, setReply] = useState('');
  const [missing, setMissing] = useState(false);
  const [live, setLive] = useState<boolean | null>(null); // status yang benar-benar dilihat pengunjung (dari server)
  const [filter, setFilter] = useState<'open' | 'all'>('open');
  const unreadTotal = useRef<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  // Izin notifikasi dibaca setelah mount (bukan saat render) supaya HTML server & browser sama
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>('unsupported');
  useEffect(() => { if ('Notification' in window) setNotifPerm(Notification.permission); }, []);

  const loadThreads = useCallback(async () => {
    const { data, error } = await supabase.from('chat_threads').select('id,visitor_name,visitor_contact,page_url,status,unread_admin,last_message,last_message_at,created_at').order('last_message_at', { ascending: false }).limit(100);
    if (error) { if (/chat_threads|schema cache|does not exist/i.test(error.message)) setMissing(true); return; }
    const rows = (data ?? []) as Thread[];
    setThreads(rows);
    const total = rows.reduce((a, t) => a + t.unread_admin, 0);
    if (unreadTotal.current !== null && total > unreadTotal.current) {
      ding();
      if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
        const t = rows.find(r => r.unread_admin > 0);
        new Notification(`Chat baru dari ${t?.visitor_name ?? 'pengunjung'}`, { body: t?.last_message ?? '' });
      }
    }
    unreadTotal.current = total;
    document.title = total > 0 ? `(${total}) Live Chat · Admin` : 'Admin';
  }, [supabase]);

  const loadMsgs = useCallback(async (id: string) => {
    const { data } = await supabase.from('chat_messages').select('id,thread_id,sender,body,created_at').eq('thread_id', id).order('id').limit(500);
    setMsgs((data ?? []) as Msg[]);
    await supabase.from('chat_threads').update({ unread_admin: 0 }).eq('id', id).gt('unread_admin', 0);
  }, [supabase]);

  // Status awal
  useEffect(() => {
    void (async () => {
      const { data, error } = await supabase.from('chat_presence').select('online,greeting').eq('id', 1).maybeSingle();
      if (error) { setMissing(true); return; }
      if (data) { setOnline(!!data.online); setGreeting(data.greeting ?? ''); }
      // Hapus percakapan yang tidak aktif > 7 hari (supabase/chat-cleanup.sql). Gagal = fungsi belum dipasang, abaikan.
      await supabase.rpc('chat_cleanup');
    })();
  }, [supabase]);

  // Polling daftar + pesan
  useEffect(() => {
    void loadThreads();
    const iv = setInterval(() => { void loadThreads(); if (sel && active) void loadMsgs(sel); }, POLL_MS);
    return () => clearInterval(iv);
  }, [loadThreads, loadMsgs, sel, active]);
  useEffect(() => { if (sel && active) void loadMsgs(sel); }, [sel, loadMsgs, active]);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight }); }, [msgs.length, sel]);

  // Detak "online" selama sakelar ON dan tab terbuka
  // (last_seen diisi jam server oleh trigger di supabase/chat-presence-fix.sql; nilai di sini hanya cadangan)
  // Sengaja TIDAK mematikan status saat tab ditutup: kalau CS buka panel di 2 tab/perangkat, menutup satu tab
  // tidak boleh membuat status offline. Tab tertutup = detak berhenti = offline otomatis ±2 menit.
  const beat = useCallback(async () => {
    await supabase.from('chat_presence').update({ online: true, last_seen: new Date().toISOString() }).eq('id', 1);
  }, [supabase]);
  useEffect(() => {
    if (!online || missing) return;
    void beat();
    const iv = setInterval(() => { void beat(); }, HEARTBEAT_MS);
    const wake = () => { if (document.visibilityState === 'visible') void beat(); };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('focus', wake);
    window.addEventListener('online', wake);
    // Web Lock: mencegah Chrome/Edge "membekukan" tab admin yang lama di latar belakang (detak tetap jalan)
    let release: (() => void) | undefined;
    if ('locks' in navigator) {
      void navigator.locks.request('bb-chat-online', () => new Promise<void>(r => { release = r; })).catch(() => {});
    }
    return () => {
      clearInterval(iv); release?.();
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('focus', wake);
      window.removeEventListener('online', wake);
    };
  }, [online, missing, beat]);

  // Status asli yang dilihat pengunjung. Kalau sakelar ON tapi server bilang offline → langsung kirim detak.
  useEffect(() => {
    if (missing) return;
    const check = async () => {
      const { data } = await supabase.rpc('chat_status');
      const isLive = !!(data as { online?: boolean } | null)?.online;
      setLive(isLive);
      if (online && !isLive) { await beat(); setLive(true); }
    };
    void check();
    const iv = setInterval(() => { void check(); }, STATUS_MS);
    return () => clearInterval(iv);
  }, [online, missing, supabase, beat]);

  async function toggleOnline() {
    const next = !online;
    const { error } = await supabase.from('chat_presence').update({ online: next, last_seen: new Date().toISOString() }).eq('id', 1);
    if (error) return notify('Gagal mengubah status: ' + error.message, 'error');
    setOnline(next);
    notify(next ? 'Kamu ONLINE. Biarkan tab ini terbuka supaya pengunjung bisa chat.' : 'Kamu OFFLINE. Pengunjung diarahkan ke WhatsApp.', 'success');
    if (next && 'Notification' in window && Notification.permission === 'default') void Notification.requestPermission().then(setNotifPerm);
  }

  async function saveGreeting() {
    const { error } = await supabase.from('chat_presence').update({ greeting: greeting.trim().slice(0, 200) || 'Halo! Ada yang bisa kami bantu?' }).eq('id', 1);
    notify(error ? 'Gagal menyimpan sapaan.' : 'Sapaan disimpan.', error ? 'error' : 'success');
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = reply.trim();
    if (!sel || !body) return;
    const { error } = await supabase.from('chat_messages').insert({ thread_id: sel, sender: 'admin', body: body.slice(0, 1000) });
    if (error) return notify('Pesan gagal dikirim: ' + error.message, 'error');
    setReply('');
    void loadMsgs(sel); void loadThreads();
  }

  async function setStatus(id: string, status: 'open' | 'closed') {
    await supabase.from('chat_threads').update({ status }).eq('id', id);
    void loadThreads();
  }
  async function remove(id: string) {
    if (!window.confirm('Hapus percakapan ini? Tidak bisa dikembalikan.')) return;
    const { error } = await supabase.from('chat_threads').delete().eq('id', id);
    if (error) return notify('Gagal menghapus.', 'error');
    setSel(null); setMsgs([]); void loadThreads();
  }

  if (missing) {
    return <div className="panel"><h2>Live Chat belum aktif</h2><p className="hint">Jalankan file <code>supabase/live-chat.sql</code> di Supabase → SQL Editor, lalu muat ulang halaman ini.</p></div>;
  }

  const shown = threads.filter(t => filter === 'all' || t.status === 'open');
  const cur = threads.find(t => t.id === sel);
  const wa = cur ? waNumber(cur.visitor_contact) : '';

  return (
    <div className="chatadm">
      <div className="chat-top">
        <div className={online ? 'acard chat-status on' : 'acard chat-status'}>
          <div className="chat-card-head">
            <span className="chat-card-title">Status live chat</span>
            {notifPerm === 'default' && <button type="button" className="chat-notif" onClick={() => { void Notification.requestPermission().then(setNotifPerm); }}><Bell size={14} /> Izinkan notifikasi</button>}
            {notifPerm === 'granted' && <span className="chat-notif ok"><Bell size={14} /> Notifikasi aktif</span>}
            {notifPerm === 'denied' && <span className="chat-notif off" title="Izinkan lagi lewat ikon gembok di kolom alamat browser"><BellOff size={14} /> Notifikasi diblokir</span>}
          </div>
          <div className="chat-status-main">
            <button type="button" role="switch" aria-checked={online} aria-label="Status live chat" className={online ? 'aswitch on' : 'aswitch'} onClick={toggleOnline}><i /></button>
            <div className="chat-status-txt">
              <span className={online ? 'chat-badge on' : 'chat-badge'}><i aria-hidden="true" />{!online ? 'Offline' : live === false ? 'Menyambungkan…' : 'Online'}</span>
              <small>{online ? 'Pengunjung bisa chat langsung dengan kamu di sini.' : 'Chat di website dialihkan ke WhatsApp.'}</small>
            </div>
          </div>
          <ul className="chat-status-info">
            <li><Monitor size={14} aria-hidden="true" /> Online selama halaman admin ini terbuka</li>
            <li><Clock size={14} aria-hidden="true" /> Tutup tab/browser → otomatis offline dalam ±2 menit</li>
          </ul>
        </div>
        <form className="acard chat-greet" onSubmit={e => { e.preventDefault(); void saveGreeting(); }}>
          <div className="chat-card-head"><label className="chat-card-title" htmlFor="chat-greeting">Sapaan pembuka</label></div>
          <textarea id="chat-greeting" rows={3} value={greeting} maxLength={200} placeholder="Halo! Ada yang bisa kami bantu?" onChange={e => setGreeting(e.target.value)} />
          <div className="chat-greet-foot">
            <small>Muncul pertama saat pengunjung membuka chat · {greeting.length}/200</small>
            <button type="submit" className="navadd">Simpan</button>
          </div>
        </form>
      </div>

      <div className="chatadm-grid">
        <aside className="panel chatadm-list">
          <div className="chatadm-listhead">
            <b>Percakapan</b>
            <div className="chatadm-filter" role="tablist" aria-label="Filter percakapan">
              <button type="button" role="tab" aria-selected={filter === 'open'} className={filter === 'open' ? 'sel' : ''} onClick={() => setFilter('open')}>Aktif <span>{threads.filter(t => t.status === 'open').length}</span></button>
              <button type="button" role="tab" aria-selected={filter === 'all'} className={filter === 'all' ? 'sel' : ''} onClick={() => setFilter('all')}>Semua <span>{threads.length}</span></button>
            </div>
          </div>
          {shown.length === 0 && <p className="chatadm-empty"><MessageCircle size={22} aria-hidden="true" />{filter === 'open' ? 'Tidak ada percakapan aktif.' : 'Belum ada percakapan.'}</p>}
          {shown.map(t => {
            const nm = (t.visitor_name || 'Pengunjung').trim();
            const ini = nm.split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || '?';
            return (
              <button type="button" key={t.id} className={`chatadm-item${t.id === sel ? ' sel' : ''}${t.unread_admin ? ' unread' : ''}${t.status === 'closed' ? ' closed' : ''}`} onClick={() => setSel(t.id)}>
                <span className="ci-av" aria-hidden="true">{ini}</span>
                <span className="ci-body">
                  <span className="ci-top"><b>{nm}</b><small>{fmt(t.last_message_at)}</small></span>
                  <span className="ci-bottom">
                    <span className="ci-msg">{t.last_message || '—'}</span>
                    {t.unread_admin > 0 ? <em aria-label={`${t.unread_admin} belum dibaca`}>{t.unread_admin}</em> : t.status === 'closed' ? <i className="ci-done">Selesai</i> : null}
                  </span>
                </span>
              </button>
            );
          })}
          <p className="chatadm-note">Percakapan tanpa pesan baru selama 7 hari terhapus otomatis.</p>
        </aside>

        <section className="panel chatadm-thread">
          {!cur ? (
            <div className="chatadm-blank">
              <span aria-hidden="true"><MessagesSquare size={26} /></span>
              <b>{threads.length ? 'Pilih percakapan' : 'Belum ada chat masuk'}</b>
              <small>{threads.length ? 'Klik salah satu percakapan di daftar untuk membaca dan membalas.' : online ? 'Chat dari pengunjung website akan muncul di sini.' : 'Nyalakan status Online supaya pengunjung bisa mengirim chat.'}</small>
            </div>
          ) : (
            <>
              <header className="chatadm-head">
                <div>
                  <b>{cur.visitor_name}</b>
                  <small>{cur.visitor_contact || 'tanpa kontak'}{cur.page_url ? ` · dari ${cur.page_url}` : ''} · mulai {fmt(cur.created_at)}</small>
                </div>
                <div className="chatadm-actions">
                  {wa && <a className="navadd" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={14} /> WhatsApp</a>}
                  {cur.status === 'open'
                    ? <button type="button" className="navadd" onClick={() => setStatus(cur.id, 'closed')}><CheckCheck size={14} /> Selesai</button>
                    : <button type="button" className="navadd" onClick={() => setStatus(cur.id, 'open')}>Buka lagi</button>}
                  <button type="button" className="navadd dangerbtn" onClick={() => remove(cur.id)} aria-label="Hapus percakapan"><Trash2 size={14} /></button>
                </div>
              </header>
              <div className="chatadm-msgs" ref={listRef}>
                {msgs.map(m => (
                  <div key={m.id} className={`cm ${m.sender === 'admin' ? 'cm-me' : 'cm-them'}`}><p>{m.body}</p><time>{fmt(m.created_at)}</time></div>
                ))}
              </div>
              <form className="chatadm-reply" onSubmit={send}>
                <textarea rows={2} maxLength={1000} placeholder="Tulis balasan… (Enter kirim, Shift+Enter baris baru)" value={reply} onChange={e => setReply(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
                <button type="submit" className="navadd go" disabled={!reply.trim()}><Send size={14} /> Kirim</button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
