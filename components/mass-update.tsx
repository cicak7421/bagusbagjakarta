'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, RefreshCw, Upload, X } from 'lucide-react';
import type { Product } from '@/lib/types';
import { toRow } from '@/lib/product-row';
import { readTable, saveBlob, writeXlsx } from '@/lib/xlsx';
import { MU_CATEGORIES, MU_KIND_LABEL, MU_SHEET, MU_STATUS_LABEL, filterProducts, planUpdate, reportSheets, templateSheets, type MuFilter, type MuKind, type MuPlan } from '@/lib/mass-update';
import { slugify } from '@/lib/safe';

type Notify = (msg: string, kind?: 'success' | 'error' | 'info') => void;
type Props = {
  supabase: SupabaseClient;
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  notify: Notify;
  explain: (e: unknown) => string;
  refreshSite: () => void;
  onClose: () => void;
};

type Log = {
  id: string; created_at: string; admin_email: string; kind: 'download' | 'upload'; file_name: string;
  filters: Partial<MuFilter>; total_rows: number; changed_count: number; created_count: number; error_count: number;
  details: { changes?: { row: number; name: string; isNew?: boolean; changes: { field: string; from: string; to: string }[] }[]; errors?: { row: number; name: string; message: string }[] };
};

const LOCAL_KEY = 'bb-mass-update-log';
const CHUNK = 100;
const stamp = () => { const d = new Date(); const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`; };
const fmtDate = (s: string) => new Date(s).toLocaleString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const isMissingTable = (e: { code?: string; message?: string } | null) => !!e && (e.code === '42P01' || e.code === 'PGRST205' || /product_mass_updates/.test(e.message ?? ''));
const readLocal = (): Log[] => { try { const v = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };

/** Mass update produk lewat Excel: download template → edit → upload, plus riwayat. */
export default function MassUpdate({ supabase, products, setProducts, notify, explain, refreshSite, onClose }: Props) {
  const [tab, setTab] = useState<'download' | 'upload'>('download');
  const [filter, setFilter] = useState<MuFilter>({ category: 'all', status: 'all', kind: 'full' });
  const [logs, setLogs] = useState<Log[]>([]);
  const [localOnly, setLocalOnly] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [plan, setPlan] = useState<MuPlan | null>(null);
  const [busy, setBusy] = useState(false);
  const [readErr, setReadErr] = useState('');
  const picked = useMemo(() => filterProducts(products, filter), [products, filter]);

  const loadLogs = useCallback(async () => {
    const { data, error } = await supabase.from('product_mass_updates').select('*').order('created_at', { ascending: false }).limit(30);
    if (error) { setLocalOnly(isMissingTable(error)); setLogs(readLocal()); return; }
    setLocalOnly(false); setLogs((data ?? []) as Log[]);
  }, [supabase]);
  useEffect(() => { loadLogs(); }, [loadLogs]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose, busy]);

  async function addLog(entry: Omit<Log, 'id' | 'created_at' | 'admin_email'>) {
    const { data: u } = await supabase.auth.getUser();
    const row = { ...entry, admin_email: u.user?.email ?? '' };
    if (!localOnly) {
      const { error } = await supabase.from('product_mass_updates').insert(row);
      if (!error) return loadLogs();
      if (!isMissingTable(error)) { notify(`Riwayat tidak tersimpan: ${explain(error)}`, 'error'); return; }
      setLocalOnly(true);
    }
    const next = [{ ...row, id: crypto.randomUUID(), created_at: new Date().toISOString() }, ...readLocal()].slice(0, 30);
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(next)); } catch { /* penuh */ }
    setLogs(next);
  }

  function downloadTemplate(f: MuFilter, record = true) {
    const list = filterProducts(products, f);
    if (!list.length) return notify('Tidak ada produk yang cocok dengan filter ini.', 'error');
    const name = `mass_update_${f.kind === 'stock' ? 'stok' : 'produk'}_${stamp()}.xlsx`;
    saveBlob(writeXlsx(templateSheets(list, f.kind ?? 'full')), name);
    if (record) addLog({ kind: 'download', file_name: name, filters: f, total_rows: list.length, changed_count: 0, created_count: 0, error_count: 0, details: {} });
  }

  async function pick(f: File | null) {
    setFile(f); setPlan(null); setReadErr('');
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) return setReadErr('Ukuran file maksimal 5 MB.');
    setBusy(true);
    try { setPlan(planUpdate(await readTable(f, MU_SHEET), products)); }
    catch (e) { setReadErr(e instanceof Error ? e.message : 'File tidak bisa dibaca.'); }
    finally { setBusy(false); }
  }

  async function apply() {
    if (!plan || !file || busy || !plan.items.length) return;
    setBusy(true);
    const takenSlugs = new Set(products.map(p => p.slug));
    const rows = plan.items.map(it => {
      const r = toRow(it.product);
      if (it.isNew) {
        let s = r.slug || slugify(r.name) || 'produk';
        while (takenSlugs.has(s)) s = `${r.slug}-${Math.random().toString(36).slice(2, 6)}`;
        r.slug = s;
      }
      takenSlugs.add(r.slug);
      return r;
    });
    let saved = 0;
    const done: typeof rows = [];
    try {
      for (let i = 0; i < rows.length; i += CHUNK) {
        const part = rows.slice(i, i + CHUNK);
        const { data, error } = await supabase.from('products').upsert(part).select('id');
        if (error) throw error;
        if ((data?.length ?? 0) < part.length) throw new Error('Sebagian produk tidak tersimpan. Pastikan akun ini terdaftar sebagai admin.');
        saved += part.length; done.push(...part);
      }
    } catch (e) {
      notify(`Gagal menyimpan${saved ? ` (${saved} produk sudah tersimpan)` : ''}: ${explain(e)}`, 'error');
    }
    if (done.length) {
      const byId = new Map(done.map(r => [r.id, r]));
      setProducts(x => [...done.filter(r => !x.some(p => p.id === r.id)), ...x.map(p => (byId.has(p.id) ? { ...p, ...byId.get(p.id) } : p))]);
      refreshSite();
      const doneIds = new Set(done.map(r => r.id));
      const ok = plan.items.filter(it => doneIds.has(it.id));
      const created = ok.filter(it => it.isNew).length;
      await addLog({
        kind: 'upload', file_name: file.name, filters: {}, total_rows: plan.totalRows, changed_count: ok.length - created, created_count: created, error_count: plan.errors.length,
        details: { changes: ok.map(it => ({ row: it.row, name: it.name, isNew: it.isNew, changes: it.changes })).slice(0, 2000), errors: plan.errors.slice(0, 2000) },
      });
      if (saved === rows.length) notify(`${ok.length - created} produk diperbarui${created ? `, ${created} produk baru` : ''}. Sudah tampil di website.`, 'success');
      setPlan(null); setFile(null);
    }
    setBusy(false);
  }

  function downloadLog(l: Log) {
    if (l.kind === 'download') {
      const f: MuFilter = { category: l.filters.category ?? 'all', status: l.filters.status ?? 'all', kind: l.filters.kind ?? 'full' };
      return downloadTemplate(f, false);
    }
    saveBlob(writeXlsx(reportSheets(l.details ?? {})), `laporan_${l.file_name.replace(/\.(xlsx|csv)$/i, '')}.xlsx`);
  }

  const changeCount = plan?.items.reduce((n, it) => n + it.changes.length, 0) ?? 0;

  return (
    <div className="pdrawer-wrap" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <aside className="pdrawer mu" role="dialog" aria-modal="true" aria-labelledby="mu-title">
        <header>
          <h2 id="mu-title">Mass update produk</h2>
          <button type="button" className="iconbtn" onClick={onClose} disabled={busy} aria-label="Tutup"><X size={18} /></button>
        </header>
        <div className="pdrawer-body">
          <div className="mu-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'download'} className={tab === 'download' ? 'on' : ''} onClick={() => setTab('download')}><Download size={15} /> 1. Download template</button>
            <button type="button" role="tab" aria-selected={tab === 'upload'} className={tab === 'upload' ? 'on' : ''} onClick={() => setTab('upload')}><Upload size={15} /> 2. Upload perubahan</button>
          </div>

          {tab === 'download' ? (
            <section className="mu-sec">
              <p className="hint">Pilih produk yang mau diubah, download file Excel-nya, ubah di Excel, lalu upload lagi di langkah 2.</p>
              <div className="mu-field"><span>Template</span>
                <div className="mu-chips">{(Object.keys(MU_KIND_LABEL) as MuKind[]).map(k => <button key={k} type="button" className={(filter.kind ?? 'full') === k ? 'chip on' : 'chip'} onClick={() => setFilter(f => ({ ...f, kind: k }))}>{MU_KIND_LABEL[k]}</button>)}</div>
              </div>
              {filter.kind === 'stock' && <p className="hint mu-note">Template stok: ganti angka di kolom <b>Stok</b>, atau isi kolom <b>Tambah / kurangi</b> untuk barang masuk (mis. 200) atau keluar (mis. -50).</p>}
              <div className="mu-field"><span>Kategori</span>
                <div className="mu-chips">{(['all', ...MU_CATEGORIES] as const).map(c => <button key={c} type="button" className={filter.category === c ? 'chip on' : 'chip'} onClick={() => setFilter(f => ({ ...f, category: c }))}>{c === 'all' ? 'Semua' : c}</button>)}</div>
              </div>
              <div className="mu-field"><span>Status</span>
                <div className="mu-chips">{(Object.keys(MU_STATUS_LABEL) as MuFilter['status'][]).map(s => <button key={s} type="button" className={filter.status === s ? 'chip on' : 'chip'} onClick={() => setFilter(f => ({ ...f, status: s }))}>{MU_STATUS_LABEL[s]}</button>)}</div>
              </div>
              <div className="mu-action">
                <button type="button" className="primary" onClick={() => downloadTemplate(filter)} disabled={!picked.length}><FileSpreadsheet size={16} /> Buat & download ({picked.length} produk)</button>
              </div>
            </section>
          ) : (
            <section className="mu-sec">
              <p className="hint">Upload file template yang sudah diedit (.xlsx, maks 5 MB). Sebelum disimpan, kamu bisa cek dulu apa saja yang berubah.</p>
              <label className={`mu-drop${busy ? ' busy' : ''}`}>
                {busy ? <span className="spin" /> : <Upload size={20} />}
                <span><b>{file ? file.name : 'Pilih file Excel'}</b><small>{file ? 'Klik untuk ganti file' : '.xlsx atau .csv dari template Mass update'}</small></span>
                <input type="file" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" disabled={busy} onChange={e => { const f = e.target.files?.[0] ?? null; pick(f).finally(() => { e.target.value = ''; }); }} />
              </label>
              {readErr && <p className="msg msg--danger mu-msg"><AlertCircle size={16} /> {readErr}</p>}
              {plan && (
                <div className="mu-preview">
                  <div className="mu-sum">
                    <span><b>{plan.totalRows}</b> baris dibaca</span>
                    <span className="ok"><b>{plan.items.filter(i => !i.isNew).length}</b> produk berubah</span>
                    {plan.items.some(i => i.isNew) && <span className="ok"><b>{plan.items.filter(i => i.isNew).length}</b> produk baru</span>}
                    <span><b>{plan.unchanged}</b> tidak berubah</span>
                    {plan.errors.length > 0 && <span className="bad"><b>{plan.errors.length}</b> error (dilewati)</span>}
                  </div>
                  {plan.errors.length > 0 && (
                    <details className="mu-list mu-errors" open>
                      <summary>Baris yang error ({plan.errors.length})</summary>
                      <ul>{plan.errors.slice(0, 200).map((e, i) => <li key={i}><em>Baris {e.row}</em> <b>{e.name}</b> <span>{e.message}</span></li>)}</ul>
                    </details>
                  )}
                  {plan.items.length > 0 ? (
                    <details className="mu-list" open>
                      <summary>Perubahan ({changeCount})</summary>
                      <ul>{plan.items.slice(0, 300).map(it => (
                        <li key={it.id}><em>Baris {it.row}</em> <b>{it.name}</b>
                          <span className="mu-chg">{it.changes.map((c, j) => <span key={j}>{c.field}: {it.isNew ? c.to : <><s>{c.from}</s> → <strong>{c.to}</strong></>}</span>)}</span>
                        </li>
                      ))}</ul>
                      {plan.items.length > 300 && <p className="hint">…dan {plan.items.length - 300} produk lain.</p>}
                    </details>
                  ) : <p className="msg mu-msg"><CheckCircle2 size={16} /> Tidak ada perubahan untuk disimpan.</p>}
                </div>
              )}
            </section>
          )}

          <section className="mu-sec mu-hist" aria-label="Riwayat">
            <div className="mu-histhead"><h3>Riwayat</h3><button type="button" className="mu-refresh" onClick={loadLogs} aria-label="Muat ulang riwayat"><RefreshCw size={14} /></button></div>
            {localOnly && <p className="hint mu-warn">Riwayat sementara hanya tersimpan di browser ini. Jalankan <code>supabase/mass-update.sql</code> di Supabase supaya riwayat tersimpan permanen.</p>}
            {logs.length === 0 ? <p className="hint">Belum ada riwayat.</p> : (
              <div className="mu-table" role="table">
                <div className="mu-tr mu-th" role="row"><span>Tanggal</span><span>Jenis</span><span>File</span><span>Diproses</span><span /></div>
                {logs.map(l => (
                  <div className="mu-tr" role="row" key={l.id}>
                    <span>{fmtDate(l.created_at)}</span>
                    <span>{l.kind === 'download' ? (l.filters?.kind === 'stock' ? 'Template stok' : 'Template lengkap') : 'Upload perubahan'}</span>
                    <span className="mu-fn" title={`${l.file_name}${l.admin_email ? ` · ${l.admin_email}` : ''}`}>{l.file_name}</span>
                    <span>{l.kind === 'download' ? `${l.total_rows} produk` : <>{l.changed_count + l.created_count} disimpan{l.error_count ? <em className="bad"> · {l.error_count} error</em> : null}</>}</span>
                    <span><button type="button" className="mu-dl" onClick={() => downloadLog(l)} title={l.kind === 'download' ? 'Download ulang template (data terbaru)' : 'Download laporan perubahan & error'}>Download</button></span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
        {tab === 'upload' && plan && (
          <footer>
            <button type="button" className="ghost" onClick={() => { setPlan(null); setFile(null); }} disabled={busy}>Batal</button>
            <span className="grow" />
            <button type="button" className="primary" onClick={apply} disabled={busy || !plan.items.length}>{busy ? <><span className="spin" /> Menyimpan…</> : <>Terapkan {plan.items.length} produk</>}</button>
          </footer>
        )}
      </aside>
    </div>
  );
}
