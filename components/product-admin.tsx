'use client';
import { useEffect, useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ChevronDown, Eye, PackageCheck, EyeOff, FileSpreadsheet, Image as ImageIcon, Pencil, Plus, Save, Search, Trash2, Upload, X } from 'lucide-react';
import type { Product } from '@/lib/types';
import type { DiscountTier } from '@/lib/discounts';
import { safeUrl, slugify } from '@/lib/safe';
import { toRow } from '@/lib/product-row';
import VariantEditor from '@/components/variant-editor';
import MassUpdate from '@/components/mass-update';
import { ProductTierSetting } from '@/components/tier-editor';

type Notify = (msg: string, kind?: 'success' | 'error' | 'info') => void;
type Props = {
  supabase: SupabaseClient;
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  notify: Notify;
  upload: (file: File, folder: string, where?: string) => Promise<string>;
  explain: (e: unknown) => string;
  refreshSite: () => void;
  globalTiers: DiscountTier[];
  /** Kabari induk kalau ada perubahan yang belum disimpan (untuk peringatan saat menutup tab). */
  onDirtyChange?: (dirty: boolean) => void;
};

const CATEGORIES: Product['category'][] = ['Spunbond', 'Paperbag', 'Coolerbag'];
const PAGE = 30;
const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,image/avif';

const blank = (): Product => ({
  id: crypto.randomUUID(), name: '', slug: '', category: 'Spunbond', description: '', size: '', price: 0, min_order: 100, stock_qty: 0,
  image_url: '', is_customizable: true, is_active: true, sort_order: 0, colors: [], motifs: [], sizes: [], sku: null, images: [],
});

/** Stok yang ditampilkan di daftar: kalau ada stok per ukuran, jumlahkan. */
export const sizeStock = (p: Product) => (p.sizes ?? []).filter(s => typeof s.stock_qty === 'number');
/** Stok efektif: total stok per ukuran kalau diatur per ukuran, kalau tidak stok utama. */
export const totalStock = (p: Product) => { const s = sizeStock(p); return s.length ? s.reduce((n, x) => n + (x.stock_qty ?? 0), 0) : p.stock_qty; };
const money = (n: number) => `Rp ${Math.round(n).toLocaleString('id-ID')}`;
/** Low stock = in stock but below LOW_FACTOR x minimum order (same rule as the storefront's "Sisa ... pcs" label). */
export const LOW_FACTOR = 2;
export const isLowStock = (p: Product) => { const s = totalStock(p); return s > 0 && s < LOW_FACTOR * Math.max(1, p.min_order); };
export type ProductStatusFilter = 'all' | 'hidden' | 'out' | 'low';
type SortKey = 'order' | 'name' | 'price' | 'stock';

/**
 * Tab "Produk & Stok": daftar ringkas (harga, stok & tampil bisa diubah langsung lalu disimpan sekaligus)
 * + panel samping untuk menambah/mengedit detail produk.
 */
export default function ProductAdmin({ supabase, products, setProducts, notify, upload, explain, refreshSite, globalTiers, onDirtyChange, initialStatus = 'all' }: Props & { initialStatus?: ProductStatusFilter }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<'all' | Product['category']>('all');
  const [status, setStatus] = useState<ProductStatusFilter>(initialStatus);
  const [sort, setSort] = useState<SortKey>('order');
  const [limit, setLimit] = useState(PAGE);
  // Perubahan cepat dari daftar (harga/stok/tampil), disimpan sekaligus
  const [edits, setEdits] = useState<Record<string, Partial<Product>>>({});
  const [saving, setSaving] = useState(false);
  // Panel edit: salinan produk yang sedang diedit (null = tertutup)
  const [draft, setDraft] = useState<Product | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [mass, setMass] = useState(false);
  const dirtyCount = Object.keys(edits).length;

  useEffect(() => { onDirtyChange?.(dirtyCount > 0 || !!draft); }, [dirtyCount, draft, onDirtyChange]);
  useEffect(() => { setLimit(PAGE); }, [q, cat, status, sort]);

  const view = (p: Product) => ({ ...p, ...edits[p.id] });
  const quick = (p: Product, d: Partial<Product>) => setEdits(e => {
    const next = { ...e[p.id], ...d };
    // Kembali ke nilai awal → tidak dihitung sebagai perubahan
    const same = (Object.keys(next) as (keyof Product)[]).every(k => next[k] === p[k]);
    const { [p.id]: _, ...rest } = e;
    return same ? rest : { ...e, [p.id]: next };
  });

  const counts = useMemo(() => ({
    all: products.length,
    hidden: products.filter(p => !p.is_active).length,
    out: products.filter(p => totalStock(p) <= 0).length,
    low: products.filter(isLowStock).length,
  }), [products]);

  const list = useMemo(() => {
    const w = q.trim().toLowerCase();
    return products.filter(p => {
      if (cat !== 'all' && p.category !== cat) return false;
      if (status === 'hidden' && p.is_active) return false;
      if (status === 'out' && totalStock(p) > 0) return false;
      if (status === 'low' && !isLowStock(p)) return false;
      return !w || `${p.name} ${p.sku ?? ''} ${p.slug}`.toLowerCase().includes(w);
    }).sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name, 'id') : sort === 'price' ? a.price - b.price : sort === 'stock' ? totalStock(a) - totalStock(b) : a.sort_order - b.sort_order);
  }, [products, q, cat, status, sort]);

  /** Set every product's minimum order at once. All site copy that mentions the minimum order follows this number. */
  async function setAllMoq() {
    if (saving || dirtyCount) return;
    const now = Math.min(...products.map(p => p.min_order).filter(n => n > 0));
    const raw = window.prompt('Minimal order untuk SEMUA produk (pcs). Semua tulisan minimal order di website ikut berubah.', String(Number.isFinite(now) ? now : 15));
    if (raw === null) return;
    const n = Math.floor(Number(raw.replace(/\D/g, '')));
    if (!n || n < 1) return notify('Isi angka minimal 1.', 'error');
    setSaving(true);
    try {
      const { data, error } = await supabase.from('products').update({ min_order: n }).gte('min_order', 0).select('id');
      if (error) return notify(`Gagal menyimpan: ${explain(error)}`, 'error');
      if ((data?.length ?? 0) < products.length) return notify('Sebagian produk tidak tersimpan. Pastikan akun ini terdaftar sebagai admin.', 'error');
      setProducts(ps => ps.map(p => ({ ...p, min_order: n })));
      refreshSite();
      notify(`Minimal order semua produk sekarang ${n.toLocaleString('id-ID')} pcs. Teks di website ikut berubah.`, 'success');
    } catch (e) { notify(`Gagal menyimpan: ${explain(e)}`, 'error'); }
    finally { setSaving(false); }
  }

  async function saveAll() {
    if (saving || !dirtyCount) return;
    const rows = products.filter(p => edits[p.id]).map(p => toRow({ ...p, ...edits[p.id] }));
    setSaving(true);
    try {
      const { data, error } = await supabase.from('products').upsert(rows).select('id');
      if (error) return notify(`Gagal menyimpan: ${explain(error)}`, 'error');
      if ((data?.length ?? 0) < rows.length) return notify('Sebagian produk tidak tersimpan. Pastikan akun ini terdaftar sebagai admin.', 'error');
      const byId = new Map(rows.map(r => [r.id, r]));
      setProducts(x => x.map(p => (byId.has(p.id) ? { ...p, ...byId.get(p.id) } : p)));
      setEdits({}); refreshSite();
      notify(`${rows.length} produk tersimpan dan sudah tampil di website.`, 'success');
    } catch (e) { notify(`Gagal menyimpan: ${explain(e)}`, 'error'); }
    finally { setSaving(false); }
  }

  const openNew = () => { setDraft(blank()); setIsNew(true); };
  const openEdit = (p: Product) => { setDraft(view(p)); setIsNew(false); };
  const close = () => { if (!saving) setDraft(null); };

  async function saveDraft() {
    if (!draft || saving) return;
    if (!draft.name.trim()) return notify('Nama produk wajib diisi.', 'error');
    const row = toRow(draft);
    if (!row.slug) return notify('Nama produk tidak valid untuk alamat halaman.', 'error');
    if (isNew && products.some(p => p.slug === row.slug)) row.slug = `${row.slug}-${Date.now().toString(36).slice(-4)}`;
    setSaving(true);
    try {
      const { data, error } = await supabase.from('products').upsert(row).select('id');
      if (error) return notify(`Gagal menyimpan produk: ${explain(error)}`, 'error');
      if (!data?.length) return notify('Produk tidak tersimpan. Pastikan akun ini terdaftar sebagai admin.', 'error');
      setProducts(x => (isNew ? [row, ...x] : x.map(p => (p.id === row.id ? { ...p, ...row } : p))));
      setEdits(({ [row.id]: _, ...rest }) => rest);
      if (isNew) { setCat('all'); setStatus('all'); setQ(''); }
      setDraft(null); refreshSite();
      notify(isNew ? `Produk "${row.name}" ditambahkan${row.is_active ? ' dan sudah tampil di website' : ' (disembunyikan)'}.` : `Produk "${row.name}" tersimpan.`, 'success');
    } catch (e) { notify(`Gagal menyimpan produk: ${explain(e)}`, 'error'); }
    finally { setSaving(false); }
  }

  async function removeDraft() {
    if (!draft || saving) return;
    if (isNew) { setDraft(null); return; }
    if (!confirm(`Hapus produk "${draft.name}" permanen?`)) return;
    setSaving(true);
    try {
      const { error } = await supabase.from('products').delete().eq('id', draft.id);
      if (error) return notify(`Gagal menghapus produk: ${explain(error)}`, 'error');
      setProducts(x => x.filter(p => p.id !== draft.id));
      setEdits(({ [draft.id]: _, ...rest }) => rest);
      setDraft(null); refreshSite(); notify(`Produk "${draft.name}" dihapus.`, 'success');
    } catch (e) { notify(`Gagal menghapus produk: ${explain(e)}`, 'error'); }
    finally { setSaving(false); }
  }

  return (
    <div className="padm">
      <div className="padm-top">
        <label className="padm-search"><Search size={17} aria-hidden="true" /><input type="search" placeholder="Cari nama atau kode SKU…" value={q} onChange={e => setQ(e.target.value)} aria-label="Cari produk" /></label>
        <button type="button" className="padm-mu-btn" onClick={() => setMass(true)} disabled={dirtyCount > 0} title={dirtyCount > 0 ? 'Simpan atau batalkan perubahan di daftar dulu' : 'Ubah banyak produk sekaligus lewat Excel'}><FileSpreadsheet size={17} /> Mass update</button>
        <button type="button" className="padm-mu-btn" onClick={setAllMoq} disabled={dirtyCount > 0 || saving} title="Ubah minimal order semua produk sekaligus"><PackageCheck size={17} /> Minimal order semua</button>
        <button className="primary" onClick={openNew}><Plus size={17} /> Tambah produk</button>
      </div>
      {mass && <MassUpdate supabase={supabase} products={products} setProducts={setProducts} notify={notify} explain={explain} refreshSite={refreshSite} onClose={() => setMass(false)} />}

      <div className="padm-filters" role="group" aria-label="Filter produk">
        {(['all', ...CATEGORIES] as const).map(c => (
          <button key={c} type="button" className={cat === c ? 'chip on' : 'chip'} onClick={() => setCat(c)}>{c === 'all' ? 'Semua kategori' : c}</button>
        ))}
        <span className="padm-sep" aria-hidden="true" />
        <button type="button" className={status === 'out' ? 'chip on warn' : 'chip'} onClick={() => setStatus(s => (s === 'out' ? 'all' : 'out'))}>Stok habis ({counts.out})</button>
        <button type="button" className={status === 'low' ? 'chip on warn' : 'chip'} onClick={() => setStatus(s => (s === 'low' ? 'all' : 'low'))}>Stok menipis ({counts.low})</button>
        <label className="padm-sort"><span>Urutkan</span><select value={sort} onChange={e => setSort(e.target.value as SortKey)}><option value="order">Urutan tampil</option><option value="name">Nama A-Z</option><option value="price">Harga termurah</option><option value="stock">Stok paling sedikit</option></select></label>
        <button type="button" className={status === 'hidden' ? 'chip on' : 'chip'} onClick={() => setStatus(s => (s === 'hidden' ? 'all' : 'hidden'))}>Disembunyikan ({counts.hidden})</button>
      </div>

      <p className="hint padm-hint">{list.length} dari {counts.all} produk. Ubah <b>harga</b>, <b>stok</b>, atau <b>tampil</b> langsung di daftar, lalu klik <b>Simpan semua</b>. Klik <b>Edit</b> untuk foto, varian, dan detail lain.</p>

      <div className="padm-table" role="table" aria-label="Daftar produk">
        <div className="padm-row padm-head" role="row">
          <span role="columnheader">Produk</span><span role="columnheader">Harga/pcs</span><span role="columnheader">Stok</span><span role="columnheader">Tampil</span><span role="columnheader"><span className="sr-only">Aksi</span></span>
        </div>
        {list.slice(0, limit).map(p0 => {
          const p = view(p0);
          const changed = !!edits[p.id];
          const perSize = sizeStock(p);
          return (
            <div className={`padm-row${changed ? ' changed' : ''}${p.is_active ? '' : ' off'}`} role="row" key={p.id}>
              <button type="button" className="padm-prod" onClick={() => openEdit(p0)} role="cell">
                <span className="padm-thumb">{safeUrl(p.image_url) ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={safeUrl(p.image_url)} alt="" loading="lazy" /> : <ImageIcon size={18} />}</span>
                <span className="padm-name"><b>{p.name || 'Tanpa nama'}</b><small>{[p.sku, p.category, p.size].filter(Boolean).join(' · ')}</small></span>
              </button>
              <label className="padm-cell" role="cell"><span className="sr-only">Harga {p.name}</span>
                <span className="padm-rp">Rp</span><input type="number" min={0} inputMode="numeric" value={p.price} onChange={e => quick(p0, { price: Math.max(0, +e.target.value) })} />
              </label>
              <div className="padm-cell" role="cell">
                {perSize.length ? (
                  <button type="button" className="padm-persize" onClick={() => openEdit(p0)} title="Stok diatur per ukuran">{totalStock(p).toLocaleString('id-ID')} <small>per ukuran</small></button>
                ) : (
                  <label className="padm-stock"><span className="sr-only">Stok {p.name}</span>
                    <input type="number" min={0} inputMode="numeric" className={p.stock_qty <= 0 ? 'zero' : ''} value={p.stock_qty} onChange={e => quick(p0, { stock_qty: Math.max(0, +e.target.value) })} />
                  </label>
                )}
              </div>
              <div className="padm-cell" role="cell">
                <button type="button" className={p.is_active ? 'padm-toggle on' : 'padm-toggle'} aria-pressed={p.is_active} onClick={() => quick(p0, { is_active: !p.is_active })} title={p.is_active ? 'Tampil di website' : 'Disembunyikan'}>
                  {p.is_active ? <Eye size={15} /> : <EyeOff size={15} />}<span>{p.is_active ? 'Tampil' : 'Sembunyi'}</span>
                </button>
              </div>
              <div className="padm-cell" role="cell"><button type="button" className="padm-edit" onClick={() => openEdit(p0)}><Pencil size={14} /> Edit</button></div>
            </div>
          );
        })}
        {list.length === 0 && <p className="padm-empty">Tidak ada produk yang cocok.</p>}
      </div>
      {list.length > limit && <div className="padm-more"><button className="navadd" onClick={() => setLimit(l => l + PAGE)}>Tampilkan {Math.min(PAGE, list.length - limit)} produk lagi ({list.length - limit} tersisa)</button></div>}

      {dirtyCount > 0 && (
        <div className="padm-savebar" role="region" aria-label="Perubahan belum disimpan">
          <span><b>{dirtyCount}</b> produk diubah, belum disimpan</span>
          <button type="button" className="ghost" onClick={() => setEdits({})} disabled={saving}>Batalkan</button>
          <button type="button" className="primary" onClick={saveAll} disabled={saving}>{saving ? <><span className="spin" /> Menyimpan…</> : <><Save size={16} /> Simpan semua</>}</button>
        </div>
      )}

      {draft && (
        <ProductDrawer
          p={draft} isNew={isNew} saving={saving} globalTiers={globalTiers}
          onChange={d => setDraft(x => (x ? { ...x, ...d } : x))}
          upload={upload} onSave={saveDraft} onClose={close} onDelete={removeDraft}
        />
      )}
    </div>
  );
}

function ProductDrawer({ p, isNew, saving, globalTiers, onChange, upload, onSave, onClose, onDelete }: {
  p: Product; isNew: boolean; saving: boolean; globalTiers: DiscountTier[];
  onChange: (d: Partial<Product>) => void;
  upload: Props['upload']; onSave: () => void; onClose: () => void; onDelete: () => void;
}) {
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [uploading, setUploading] = useState(false);
  const where = 'tombol Simpan produk';
  const gallery = p.images ?? [];

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    try {
      let main = p.image_url;
      const extra = [...gallery];
      for (const f of Array.from(files).slice(0, 9)) {
        const url = await upload(f, 'products', where);
        if (!url) continue;
        if (!main) main = url; else if (extra.length < 8) extra.push(url);
      }
      onChange({ image_url: main, images: extra });
    } finally { setUploading(false); }
  }

  const setName = (name: string) => onChange(slugTouched ? { name } : { name, slug: slugify(`${name}${p.sku ? `-${p.sku}` : ''}`) });

  return (
    <div className="pdrawer-wrap" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <aside className="pdrawer" role="dialog" aria-modal="true" aria-labelledby="pdrawer-title">
        <header>
          <h2 id="pdrawer-title">{isNew ? 'Tambah produk' : 'Edit produk'}</h2>
          <button type="button" className="iconbtn" onClick={onClose} aria-label="Tutup"><X size={18} /></button>
        </header>

        <div className="pdrawer-body">
          <section className="pd-photos" aria-label="Foto produk">
            <div className="pd-main">
              {safeUrl(p.image_url) ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={safeUrl(p.image_url)} alt="" /> : <span className="pd-empty"><ImageIcon size={28} /><small>Belum ada foto</small></span>}
            </div>
            <div className="pd-gal">
              {gallery.map((u, i) => (
                <span className="pd-galitem" key={u}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {safeUrl(u) && <img src={safeUrl(u)} alt="" loading="lazy" />}
                  <button type="button" title="Jadikan foto utama" onClick={() => onChange({ image_url: u, images: [p.image_url, ...gallery.filter((_, j) => j !== i)].filter(Boolean) })}>★</button>
                  <button type="button" className="danger" title="Hapus foto" onClick={() => onChange({ images: gallery.filter((_, j) => j !== i) })}>×</button>
                </span>
              ))}
              {p.image_url && <button type="button" className="pd-galitem pd-rm" title="Hapus foto utama" onClick={() => onChange({ image_url: gallery[0] ?? '', images: gallery.slice(1) })}>Hapus foto utama</button>}
              {gallery.length < 8 && (
                <label className="pd-add">{uploading ? <span className="spin" /> : <Upload size={16} />}<span>{uploading ? 'Mengupload…' : p.image_url ? 'Tambah foto' : 'Upload foto'}</span>
                  <input type="file" accept={ACCEPT} multiple disabled={uploading} onChange={e => { const f = e.target.files; addPhotos(f).finally(() => { e.target.value = ''; }); }} />
                </label>
              )}
            </div>
            <p className="hint">Foto pertama jadi foto utama. Bisa pilih beberapa foto sekaligus, otomatis dikompres.</p>
          </section>

          <section className="pd-grid" aria-label="Info produk">
            <label className="span2">Nama produk *<input value={p.name} autoFocus={isNew} placeholder="mis. Spunbond Floral Navy" onChange={e => setName(e.target.value)} /></label>
            <label>Kategori<select value={p.category} onChange={e => onChange({ category: e.target.value as Product['category'] })}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>Kode SKU <small>(opsional)</small><input value={p.sku ?? ''} maxLength={24} placeholder="SP34" onChange={e => onChange({ sku: e.target.value })} /></label>
            <label>Harga / pcs<div className="pd-money"><span>Rp</span><input type="number" min={0} inputMode="numeric" value={p.price} onChange={e => onChange({ price: Math.max(0, +e.target.value) })} /></div><small className="pd-help">{p.price > 0 ? money(p.price) : 'Isi 0 untuk tampil "Tanya harga"'}</small></label>
            {(p.sizes ?? []).length > 0 ? (
              <label>Stok total<input value={`${totalStock(p).toLocaleString('id-ID')} pcs`} readOnly tabIndex={-1} /><small className="pd-help">Dijumlah dari stok per ukuran di bawah.</small></label>
            ) : (
              <label>Stok (pcs)<input type="number" min={0} inputMode="numeric" value={p.stock_qty} onChange={e => onChange({ stock_qty: Math.max(0, +e.target.value) })} /></label>
            )}
            <label>Minimal order (pcs)<input type="number" min={1} inputMode="numeric" value={p.min_order} onChange={e => onChange({ min_order: Math.max(1, +e.target.value) })} /></label>
            <label>Ukuran<input value={p.size} placeholder="mis. 32 × 27 × 10 cm" onChange={e => onChange({ size: e.target.value })} /></label>
            {(p.sizes ?? []).length > 0 && (
              <div className="span2 pd-sizestock">
                <b>Stok per ukuran</b>
                {(p.sizes ?? []).map((s, i) => (
                  <label key={i}><span>{s.name || `Ukuran ${i + 1}`}</span>
                    <input type="number" min={0} inputMode="numeric" placeholder={String(p.stock_qty)} value={s.stock_qty ?? ''} onChange={e => onChange({ sizes: (p.sizes ?? []).map((x, j) => (j === i ? { ...x, stock_qty: e.target.value === '' ? null : Math.max(0, +e.target.value) } : x)) })} />
                  </label>
                ))}
                <small className="pd-help">Tambah/hapus ukuran di bagian Varian di bawah.</small>
              </div>
            )}
            <label className="span2">Deskripsi<textarea rows={3} value={p.description} placeholder="Bahan, kegunaan, kelebihan…" onChange={e => onChange({ description: e.target.value })} /></label>
            <div className="span2 pd-checks">
              <label className="check"><input type="checkbox" checked={p.is_active} onChange={e => onChange({ is_active: e.target.checked })} /> Tampil di website</label>
              <label className="check"><input type="checkbox" checked={p.is_customizable} onChange={e => onChange({ is_customizable: e.target.checked })} /> Bisa custom</label>
            </div>
          </section>

          <details className="pd-more">
            <summary><ChevronDown size={16} /> Varian: warna, ukuran, motif <small>{[p.colors.length && `${p.colors.length} warna`, (p.sizes ?? []).length && `${(p.sizes ?? []).length} ukuran`, p.motifs.length && `${p.motifs.length} motif`].filter(Boolean).join(', ') || 'opsional'}</small></summary>
            <div className="pd-more-body">
              <VariantEditor kind="color" items={p.colors} onChange={colors => onChange({ colors })} upload={f => upload(f, 'variants', where)} />
              <VariantEditor kind="size" items={p.sizes ?? []} onChange={sizes => onChange({ sizes })} upload={f => upload(f, 'variants', where)} />
              <VariantEditor kind="motif" items={p.motifs} onChange={motifs => onChange({ motifs })} upload={f => upload(f, 'variants', where)} />
            </div>
          </details>

          <details className="pd-more">
            <summary><ChevronDown size={16} /> Pengaturan lanjutan <small>alamat halaman, urutan, diskon grosir</small></summary>
            <div className="pd-more-body pd-grid">
              <label className="span2">Alamat halaman (slug)<input value={p.slug} placeholder="otomatis dari nama" onChange={e => { setSlugTouched(true); onChange({ slug: e.target.value }); }} /><small className="pd-help">bagusbagus88.com/produk/{slugify(p.slug || p.name) || '…'}</small></label>
              <label>Urutan tampil<input type="number" value={p.sort_order} onChange={e => onChange({ sort_order: +e.target.value })} /><small className="pd-help">Angka kecil tampil lebih dulu.</small></label>
              <label>Link foto utama<input placeholder="https://…" value={p.image_url} onChange={e => onChange({ image_url: e.target.value })} /></label>
              <div className="span2"><ProductTierSetting value={p.qty_discounts} global={globalTiers} onChange={qty_discounts => onChange({ qty_discounts })} /></div>
            </div>
          </details>
        </div>

        <footer>
          <button type="button" className="danger ghost" onClick={onDelete} disabled={saving}><Trash2 size={15} /> {isNew ? 'Buang' : 'Hapus'}</button>
          <span className="grow" />
          <button type="button" className="ghost" onClick={onClose} disabled={saving}>Batal</button>
          <button type="button" className="primary" onClick={onSave} disabled={saving || uploading}>{saving ? <><span className="spin" /> Menyimpan…</> : <><Save size={16} /> {isNew ? 'Simpan produk' : 'Simpan perubahan'}</>}</button>
        </footer>
      </aside>
    </div>
  );
}
