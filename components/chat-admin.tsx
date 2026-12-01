'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Bell, CheckCheck, MessageCircle, Send, Trash2 } from 'lucide-react';

type Notify = (text: string, kind?: 'success' | 'error' | 'info') => void;
type Thread = { id: string; visitor_name: string; visitor_contact: string; page_url: string; status: 'open' | 'closed'; unread_admin: number; last_message: string; last_message_at: string; created_at: string };
type Msg = { id: number; thread_id: string; sender: 'visitor' | 'admin'; body: string; created_at: string };

const HEARTBEAT_MS = 30_000;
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
 * - Sakelar "Online": selama ON dan tab ini terbuka, pengunjung melihat CS online (detak tiap 30 dtk).
 * - Pesan baru dicek tiap 3 detik; ada bunyi + notifikasi browser saat pesan pengunjung masuk.
 */
export default function ChatAdmin({ supabase, notify }: { supabase: SupabaseClient; notify: Notify }) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [online, setOnline] = useState(false);
  const [greeting, setGreeting] = useState('');
  const [reply, setReply] = useState('');
  const [missing, setMissing] = useState(false);
  const [filter, setFilter] = useState<'open' | 'all'>('open');
  const unreadTotal = useRef<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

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
    const iv = setInterval(() => { void loadThreads(); if (sel) void loadMsgs(sel); }, POLL_MS);
    return () => clearInterval(iv);
  }, [loadThreads, loadMsgs, sel]);
  useEffect(() => { if (sel) void loadMsgs(sel); }, [sel, loadMsgs]);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight }); }, [msgs.length, sel]);

  // Detak "online" selama sakelar ON dan tab terbuka
  useEffect(() => {
    if (!online || missing) return;
    const beat = () => supabase.from('chat_presence').update({ online: true, last_seen: new Date().toISOString() }).eq('id', 1);
    void beat();
    const iv = setInterval(() => { void beat(); }, HEARTBEAT_MS);
    const off = () => { void supabase.from('chat_presence').update({ online: false }).eq('id', 1); };
    window.addEventListener('pagehide', off);
    return () => { clearInterval(iv); window.removeEventListener('pagehide', off); };
  }, [online, missing, supabase]);

  async function toggleOnline() {
    const next = !online;
    const { error } = await supabase.from('chat_presence').update({ online: next, last_seen: new Date().toISOString() }).eq('id', 1);
    if (error) return notify('Gagal mengubah status: ' + error.message, 'error');
    setOnline(next);
    notify(next ? 'Kamu ONLINE. Biarkan tab ini terbuka supaya pengunjung bisa chat.' : 'Kamu OFFLINE. Pengunjung diarahkan ke WhatsApp.', 'success');
    if (next && 'Notification' in window && Notification.permission === 'default') void Notification.requestPermission();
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
      <div className="panel chatadm-top">
        <button type="button" className={online ? 'chat-online on' : 'chat-online'} onClick={toggleOnline} aria-pressed={online}>
          <i /> {online ? 'ONLINE: pengunjung bisa live chat' : 'OFFLINE: pengunjung diarahkan ke WhatsApp'}
        </button>
        <label className="chat-greet">Sapaan pembuka
          <span><input value={greeting} maxLength={200} onChange={e => setGreeting(e.target.value)} /><button type="button" className="navadd" onClick={saveGreeting}>Simpan</button></span>
        </label>
        {'Notification' in (typeof window !== 'undefined' ? window : {}) && (
          <button type="button" className="navadd" onClick={() => Notification.requestPermission()}><Bell size={14} /> Izinkan notifikasi</button>
        )}
      </div>
      <p className="hint">Status online hanya aktif selama halaman ini terbuka (di HP atau laptop). Tutup tab = otomatis offline dalam ±1,5 menit. Percakapan tanpa pesan baru selama 7 hari terhapus otomatis.</p>

      <div className="chatadm-grid">
        <aside className="panel chatadm-list">
          <div className="chatadm-filter">
            <button type="button" className={filter === 'open' ? 'sel' : ''} onClick={() => setFilter('open')}>Aktif</button>
            <button type="button" className={filter === 'all' ? 'sel' : ''} onClick={() => setFilter('all')}>Semua</button>
          </div>
          {shown.length === 0 && <p className="hint">Belum ada percakapan.</p>}
          {shown.map(t => (
            <button type="button" key={t.id} className={`chatadm-item${t.id === sel ? ' sel' : ''}${t.unread_admin ? ' unread' : ''}`} onClick={() => setSel(t.id)}>
              <span className="ci-top"><b>{t.visitor_name || 'Pengunjung'}</b><small>{fmt(t.last_message_at)}</small></span>
              <span className="ci-msg">{t.last_message}</span>
              {t.unread_admin > 0 && <em>{t.unread_admin}</em>}
            </button>
          ))}
        </aside>

        <section className="panel chatadm-thread">
          {!cur ? <p className="hint">Pilih percakapan di sebelah kiri.</p> : (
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
