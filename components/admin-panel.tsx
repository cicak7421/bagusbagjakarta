'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { NavLink, Product, SiteSettings } from '@/lib/types';
import { LogOut, Save, Plus, Trash2, Upload, Settings, Package, ExternalLink, FileText, ChevronUp, ChevronDown, LayoutTemplate, ClipboardList, MessagesSquare } from 'lucide-react';
import BlogAdmin from '@/components/blog-admin';
import OrdersAdmin from '@/components/orders-admin';
import ChatAdmin from '@/components/chat-admin';
import ProductAdmin from '@/components/product-admin';
import { IMAGE_EXT, MAX_UPLOAD_BYTES, safeUrl } from '@/lib/safe';
import { compressImage, formatBytes } from '@/lib/compress-image';
import { demoSettings } from '@/lib/demo-settings';
import { normalizeImages, normalizeOptions, normalizeSizes } from '@/lib/variants';
import { MAX_NAV_LINKS, normalizeNavLinks, normalizeNavUrl } from '@/lib/nav';
import { Toasts, useToasts } from '@/components/toast';
import { DEFAULT_PROMO, normalizePromo, promoHasContent } from '@/lib/promo';
import { PromoModal } from '@/components/promo-popup';
import SectionsAdmin, { validateSections } from '@/components/sections-admin';
import ShippingAdmin from '@/components/shipping-admin';
import { DEFAULT_SHIP_SETTINGS, normalizeShipSettings, type ShipSettings } from '@/lib/shipping';
import { TierRows } from '@/components/tier-editor';
import { normalizeTiers } from '@/lib/discounts';
import { defaultSections, normalizeSections, type PageSections } from '@/lib/sections';

const SITE_FIELDS = ['company_name', 'tagline', 'hero_title', 'hero_subtitle', 'address', 'google_maps_url', 'whatsapp_number', 'whatsapp_message'] as const;

/** Ubah error Supabase jadi kalimat yang bisa langsung ditindaklanjuti. */
function explain(err: unknown): string {
  const msg = err instanceof Error ? err.message : typeof err === 'object' && err && 'message' in err ? String((err as { message: unknown }).message) : String(err);
  if (/promo_popup/.test(msg)) return 'Kolom popup belum ada di database. Jalankan file supabase/promo-popup.sql di Supabase SQL Editor, lalu coba lagi.';
  if (/page_sections/.test(msg)) return 'Kolom konten halaman belum ada di database. Jalankan file supabase/page-sections.sql di Supabase SQL Editor, lalu coba lagi.';
  if (/nav_links/.test(msg)) return 'Kolom menu belum ada di database. Jalankan file supabase/nav-links.sql di Supabase SQL Editor, lalu coba lagi.';
  if (/row-level security|permission denied/i.test(msg)) return 'Ditolak database: akun ini belum terdaftar sebagai admin. Jalankan baris insert admin_users di supabase/security.sql.';
  if (/jwt|not authenticated|session/i.test(msg)) return 'Sesi login habis. Silakan login ulang lalu coba simpan lagi.';
  if (/failed to fetch|network/i.test(msg)) return 'Tidak bisa terhubung ke server. Cek koneksi internet lalu coba lagi.';
  if (/duplicate/i.test(msg)) return 'Slug sudah dipakai data lain. Ganti dengan slug berbeda.';
  return msg || 'Terjadi kesalahan yang tidak diketahui.';
}

/** Minta server membuat ulang halaman publik yang di-cache, supaya perubahan langsung tampil. */
export const refreshSite = () => { fetch('/api/revalidate', { method: 'POST' }).catch(() => {}); };

const NAV_SUGGESTIONS = ['/produk', '/custom', '/tentang-kami', '/faq', '/kontak', '/blog'];

export default function AdminPanel() {
  const [tab, setTab] = useState<'orders' | 'chat' | 'site' | 'pages' | 'products' | 'blog'>('orders');
  const [settings, setSettings] = useState<SiteSettings>(demoSettings);
  const [products, setProducts] = useState<Product[]>([]);
  const [posts, setPosts] = useState<{ slug: string; title: string }[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [previewPromo, setPreviewPromo] = useState(false);
  const [productsDirty, setProductsDirty] = useState(false);
  // Pengaturan pengiriman (kolom terpisah, disimpan lewat panel Pengiriman). null = belum dimuat.
  const [ship, setShip] = useState<{ v: ShipSettings; available: boolean } | null>(null);
  const [sections, setSections] = useState<PageSections>(() => defaultSections());
  const [sectionsDirty, setSectionsDirty] = useState(false);
  const { items: toasts, notify, dismiss } = useToasts();
  const [supabase] = useState(() => createClient());

  useEffect(() => {
    (async () => {
      try {
        const [s, p, b] = await Promise.all([
          supabase.from('site_settings').select('*').limit(1).maybeSingle(),
          supabase.from('products').select('*').order('sort_order'),
          supabase.from('blog_posts').select('slug,title').order('created_at', { ascending: false }),
        ]);
        if (s.error) notify(`Gagal memuat pengaturan website: ${explain(s.error)}`, 'error');
        if (p.error) notify(`Gagal memuat produk: ${explain(p.error)}`, 'error');
        if (s.data) {
          // page_sections disimpan terpisah (tab Konten Halaman) supaya tidak ikut tertimpa saat menyimpan Pengaturan Website
          const { page_sections: rawSections, shipping_settings: rawShip, ...siteRow } = s.data as Record<string, unknown> & { page_sections?: unknown; shipping_settings?: unknown };
          setShip({ v: 'shipping_settings' in s.data ? normalizeShipSettings(rawShip) : DEFAULT_SHIP_SETTINGS, available: 'shipping_settings' in s.data });
          setSettings({ ...demoSettings, ...(siteRow as unknown as SiteSettings), nav_links: normalizeNavLinks(siteRow.nav_links), promo_popup: normalizePromo(siteRow.promo_popup) });
          setSections(normalizeSections(rawSections));
        }
        if (p.data) setProducts(p.data.map(r => ({ ...r, colors: normalizeOptions(r.colors), motifs: normalizeOptions(r.motifs), sizes: normalizeSizes(r.sizes), images: normalizeImages(r.images) })));
        if (b.data) setPosts(b.data);
      } catch (e) { notify(`Gagal memuat data: ${explain(e)}`, 'error'); }
    })();
  }, [supabase, notify]);

  // Peringatan kalau menutup halaman saat masih ada produk yang belum disimpan
  useEffect(() => {
    if (!productsDirty && !sectionsDirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [productsDirty, sectionsDirty]);

  async function upload(file: File, folder: string, where = 'ikon simpan (disket) pada produk ini') {
    if (!IMAGE_EXT[file.type]) { notify('Format gambar harus JPG, PNG, WebP, GIF, atau AVIF.', 'error'); return ''; }
    try {
      // Kompres otomatis di browser — tidak ada batas ukuran file asli.
      const r = await compressImage(file, { maxDim: folder === 'variants' ? 800 : 1600 });
      if (r.finalBytes > MAX_UPLOAD_BYTES) { notify('Gambar terlalu besar untuk dikompres. Coba gambar lain.', 'error'); return ''; }
      const ext = r.ext || IMAGE_EXT[file.type];
      const type = r.type || file.type;
      const key = `${folder}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from('media').upload(key, r.file, { upsert: false, contentType: type, cacheControl: '31536000' });
      if (error) { notify(`Upload gagal: ${explain(error)}`, 'error'); return ''; }
      const info = r.compressed ? ` (dikompres otomatis ${formatBytes(r.originalBytes)} → ${formatBytes(r.finalBytes)})` : '';
      notify(`Gambar berhasil diupload${info}, tapi BELUM tersimpan. Klik ` + where + ' agar tampil di website.', 'info');
      return supabase.storage.from('media').getPublicUrl(key).data.publicUrl;
    } catch (e) { notify(`Upload gagal: ${explain(e)}`, 'error'); return ''; }
  }

  async function saveSite() {
    if (busy) return;
    const clean = { ...settings, whatsapp_number: settings.whatsapp_number.replace(/\D/g, ''), google_maps_url: safeUrl(settings.google_maps_url), hero_image_url: safeUrl(settings.hero_image_url), hero_video_url: safeUrl(settings.hero_video_url) };
    if (clean.whatsapp_number.length < 8) return notify('Nomor WhatsApp tidak valid (pakai format 62812…).', 'error');

    // Validasi menu navigasi: baris yang benar-benar kosong dibuang, sisanya wajib lengkap & valid.
    const navLinks: NavLink[] = [];
    for (const [i, l] of (settings.nav_links ?? []).entries()) {
      const label = l.label.trim();
      if (!label && !l.url.trim()) continue;
      if (!label) return notify(`Menu #${i + 1}: nama menu wajib diisi.`, 'error');
      const url = normalizeNavUrl(l.url);
      if (!url) return notify(`Menu "${label}": link tidak valid. Pakai /#produk, /blog/nama-artikel, atau https://…`, 'error');
      navLinks.push({ label: label.slice(0, 24), url, new_tab: !!l.new_tab });
    }

    // Validasi popup promosi
    const pr = settings.promo_popup ?? DEFAULT_PROMO;
    const btnLabel = pr.button_label.trim();
    const btnUrl = pr.button_url.trim() ? normalizeNavUrl(pr.button_url) : '';
    if (pr.button_url.trim() && !btnUrl) return notify('Popup promosi: link tombol tidak valid. Pakai /#produk, /blog/nama-artikel, atau https://…', 'error');
    if (btnLabel && !btnUrl) return notify('Popup promosi: isi link tombol, atau kosongkan teks tombolnya.', 'error');
    if (btnUrl && !btnLabel) return notify('Popup promosi: isi teks tombol, atau kosongkan link tombolnya.', 'error');
    const promo = normalizePromo({ ...pr, enabled: pr.enabled });
    if (promo.enabled && !promoHasContent(promo)) return notify('Popup promosi aktif tapi masih kosong. Upload gambar atau isi teks dulu.', 'error');

    setBusy('site');
    try {
      const { data, error } = await supabase.from('site_settings')
        .upsert({ ...clean, qty_discounts: normalizeTiers(clean.qty_discounts), nav_links: navLinks, promo_popup: promo, id: clean.id || undefined, updated_at: new Date().toISOString() }).select().maybeSingle();
      if (error) return notify(`Gagal menyimpan: ${explain(error)}`, 'error');
      if (!data) return notify('Gagal menyimpan: database tidak mengubah data apa pun. Pastikan akun ini terdaftar sebagai admin (security.sql).', 'error');
      setSettings({ ...clean, qty_discounts: normalizeTiers(clean.qty_discounts), id: data.id ?? clean.id, nav_links: navLinks, promo_popup: promo });
      refreshSite(); notify('Pengaturan website tersimpan dan sudah tampil di website.', 'success');
    } catch (e) { notify(`Gagal menyimpan: ${explain(e)}`, 'error'); }
    finally { setBusy(null); }
  }

  async function saveSections() {
    if (busy) return;
    const problem = validateSections(sections);
    if (problem) return notify(problem, 'error');
    if (!settings.id) return notify('Pengaturan website belum ada di database. Buka tab Website, klik Simpan perubahan sekali, lalu coba lagi.', 'error');
    const clean = normalizeSections(sections);
    setBusy('sections');
    try {
      const { data, error } = await supabase.from('site_settings').update({ page_sections: clean, updated_at: new Date().toISOString() }).eq('id', settings.id).select('id');
      if (error) return notify(`Gagal menyimpan konten halaman: ${explain(error)}`, 'error');
      if (!data?.length) return notify('Gagal menyimpan: database tidak mengubah data apa pun. Pastikan akun ini terdaftar sebagai admin (security.sql).', 'error');
      setSections(clean); setSectionsDirty(false);
      refreshSite(); notify('Konten halaman tersimpan dan sudah tampil di website.', 'success');
    } catch (e) { notify(`Gagal menyimpan konten halaman: ${explain(e)}`, 'error'); }
    finally { setBusy(null); }
  }

  // ---- Popup promosi ----
  const promo = settings.promo_popup ?? DEFAULT_PROMO;
  const setPromo = (d: Partial<typeof DEFAULT_PROMO>) => setSettings(s => ({ ...s, promo_popup: { ...(s.promo_popup ?? DEFAULT_PROMO), ...d } }));

  // ---- Menu navigasi ----
  const links = settings.nav_links ?? [];
  const setLinks = (next: NavLink[]) => setSettings(s => ({ ...s, nav_links: next }));
  const patchLink = (i: number, d: Partial<NavLink>) => setLinks(links.map((l, j) => (j === i ? { ...l, ...d } : l)));
  const moveLink = (i: number, dir: -1 | 1) => { const j = i + dir; if (j < 0 || j >= links.length) return; const n = [...links]; [n[i], n[j]] = [n[j], n[i]]; setLinks(n); };

  return (
    <main className="admin">
      <aside>
        <div className="brand">{/* eslint-disable-next-line @next/next/no-img-element */}<img className="brandmark brandmark--img" src="/icon.svg" alt="" /><span>Bagus-Bagus <b>Admin</b></span></div>
        <div className="sidegroup">
          <button className={tab === 'orders' ? 'sel' : ''} onClick={() => setTab('orders')}><ClipboardList /> Pesanan</button>
          <button className={tab === 'chat' ? 'sel' : ''} onClick={() => setTab('chat')}><MessagesSquare /> Live Chat</button>
          <button className={tab === 'site' ? 'sel' : ''} onClick={() => setTab('site')}><Settings /> Website</button>
          <button className={tab === 'pages' ? 'sel' : ''} onClick={() => setTab('pages')}><LayoutTemplate /> Konten Halaman</button>
          <button className={tab === 'products' ? 'sel' : ''} onClick={() => setTab('products')}><Package /> Produk & Stok</button>
          <button className={tab === 'blog' ? 'sel' : ''} onClick={() => setTab('blog')}><FileText /> Blog</button>
          <a href="/" target="_blank" rel="noopener noreferrer"><ExternalLink /> Lihat Website</a>
        </div>
        <button className="logout" onClick={async () => { await supabase.auth.signOut(); location.href = '/admin/login'; }}><LogOut /> Logout</button>
      </aside>
      <section className="admincontent">
        <header><div><span className="kicker">CONTROL CENTER</span><h1>{tab === 'orders' ? 'Pesanan Masuk' : tab === 'chat' ? 'Live Chat' : tab === 'site' ? 'Pengaturan Website' : tab === 'pages' ? 'Konten Halaman' : tab === 'blog' ? 'Artikel Blog' : 'Katalog Produk'}</h1></div></header>
        {/* Live Chat selalu terpasang (disembunyikan saja) supaya status ONLINE & notifikasi chat tetap jalan saat admin membuka menu lain */}
        <div hidden={tab !== 'chat'}><ChatAdmin supabase={supabase} notify={notify} active={tab === 'chat'} /></div>
        {tab === 'orders' ? <OrdersAdmin supabase={supabase} notify={notify} /> : tab === 'chat' ? null : tab === 'blog' ? <BlogAdmin notify={notify} /> : tab === 'pages' ? (
          <SectionsAdmin sections={sections} onChange={s => { setSections(s); setSectionsDirty(true); }} upload={f => upload(f, 'sections', 'tombol "Simpan perubahan" di bawah')} onSave={saveSections} saving={busy === 'sections'} dirty={sectionsDirty} />
        ) : tab === 'site' ? (
          <div className="panel">
            <h2>Konten & Media</h2><p className="hint">Semua field di bawah bisa diubah tanpa edit HTML.</p>
            <div className="formgrid">{SITE_FIELDS.map(k => <label key={k}>{k.replaceAll('_', ' ')}<input value={settings[k]} onChange={e => setSettings({ ...settings, [k]: e.target.value })} /></label>)}</div>
            <label>about<textarea value={settings.about} onChange={e => setSettings({ ...settings, about: e.target.value })} /></label>
            <label>Info pembayaran / rekening transfer (tampil di halaman pesanan customer)<textarea placeholder={'Contoh:\nBCA 1234567890 a.n. PT. Dinamika Abadi Indonesia\nMandiri 0987654321 a.n. PT. Dinamika Abadi Indonesia'} value={settings.payment_info} onChange={e => setSettings({ ...settings, payment_info: e.target.value })} /></label>
            <div className="mediafields">
              <div style={{ display: 'grid', gap: 7 }}>
                <label>Gambar brand untuk Google (opsional, tidak tampil di beranda)<input placeholder="https://…"value={settings.hero_image_url} onChange={e => setSettings({ ...settings, hero_image_url: e.target.value })} /></label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <label className="upload" style={{ padding: '0 12px', display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, fontWeight: 700 }}><Upload size={15} /> Upload gambar<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const url = await upload(f, 'hero', 'tombol simpan pengaturan website'); if (url) setSettings({ ...settings, hero_image_url: url }); }} /></label>
                  {settings.hero_image_url && <button type="button" className="upload" style={{ padding: '0 12px', fontSize: 12, fontWeight: 700 }} onClick={() => setSettings({ ...settings, hero_image_url: '' })}>Hapus gambar</button>}
                </div>
              </div>
              <label>Hero video URL (MP4)<input value={settings.hero_video_url} onChange={e => setSettings({ ...settings, hero_video_url: e.target.value })} /></label>
            </div>
            <h2 style={{ marginTop: 8 }}>Popup Promosi</h2>
            <p className="hint">Muncul otomatis saat pengunjung membuka website, dan bisa ditutup dengan tombol X. Gambar dan teks bersifat opsional, isi salah satu atau keduanya. Setelah ditutup, popup tidak muncul lagi selama pengunjung masih di sesi yang sama, dan muncul lagi kalau kamu mengganti isinya.</p>
            <div className="promoedit">
              <label className="check"><input type="checkbox" checked={promo.enabled} onChange={e => setPromo({ enabled: e.target.checked })} /> Tampilkan popup promosi di website</label>
              <div className="promoimg">
                {promo.image_url ? <img src={promo.image_url} alt="Pratinjau gambar popup" /> : <div className="promoempty">Belum ada gambar</div>}
                <div className="promoimgbtns">
                  <label className="upload wide"><Upload size={15} /> {promo.image_url ? 'Ganti gambar' : 'Upload gambar'}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const url = await upload(f, 'promo', 'tombol "Simpan perubahan" di bawah'); if (url) setPromo({ image_url: url }); }} /></label>
                  {promo.image_url && <button type="button" className="navadd" onClick={() => setPromo({ image_url: '' })}><Trash2 size={14} /> Hapus gambar</button>}
                </div>
              </div>
              <div className="promofields">
                <label>Judul (opsional)<input type="text" maxLength={80} placeholder="Diskon 20% untuk order pertama" value={promo.title} onChange={e => setPromo({ title: e.target.value })} /></label>
                <label>Teks (opsional)<textarea maxLength={500} rows={3} placeholder="Tulis detail promo di sini…" value={promo.text} onChange={e => setPromo({ text: e.target.value })} /></label>
                <div className="promo2">
                  <label>Teks tombol (opsional)<input type="text" maxLength={24} placeholder="Lihat promo" value={promo.button_label} onChange={e => setPromo({ button_label: e.target.value })} /></label>
                  <label>Link tombol<input type="text" placeholder="/#produk atau https://…" list="navurls" value={promo.button_url} onChange={e => setPromo({ button_url: e.target.value })} /></label>
                </div>
              </div>
              <button type="button" className="navadd" onClick={() => setPreviewPromo(true)} disabled={!promoHasContent(normalizePromo(promo))}><ExternalLink size={14} /> Pratinjau popup</button>
            </div>
            {previewPromo && <PromoModal promo={normalizePromo({ ...promo, enabled: true })} onClose={() => setPreviewPromo(false)} />}
            <h2 style={{ marginTop: 8 }}>Diskon Bertingkat (Grosir)</h2>
            <p className="hint">Berlaku untuk semua produk, dihitung per varian (warna/ukuran/motif yang sama). Produk tertentu bisa diberi tier khusus atau tanpa diskon di tab Produk &amp; Stok. Harga final dihitung ulang di server saat pesanan dibuat. Klik <b>Simpan perubahan</b> di bawah setelah mengubah.</p>
            <TierRows tiers={settings.qty_discounts ?? []} onChange={t => setSettings(s => ({ ...s, qty_discounts: t }))} />
            <h2 style={{ marginTop: 8 }}>Menu Navigasi</h2>
            <p className="hint">Atur menu di bagian atas website. Isi link dengan <code>/custom</code>, <code>/faq</code>, <code>/kontak</code> untuk membuka halaman, <code>/blog/nama-artikel</code> untuk membuka artikel, atau <code>https://…</code> untuk link luar. Centang &quot;Tab baru&quot; supaya link terbuka di tab baru.</p>
            <datalist id="navurls">{NAV_SUGGESTIONS.map(u => <option key={u} value={u} />)}{posts.map(p => <option key={p.slug} value={`/blog/${p.slug}`} label={p.title} />)}</datalist>
            <div className="navedit">
              {links.length === 0 && <p className="hint">Belum ada menu — navbar akan kosong.</p>}
              {links.map((l, i) => (
                <div className="navrow" key={i}>
                  <input type="text" aria-label={`Nama menu ${i + 1}`} placeholder="Nama menu" maxLength={24} value={l.label} onChange={e => patchLink(i, { label: e.target.value })} />
                  <input type="text" aria-label={`Link menu ${i + 1}`} placeholder="/blog/custom-goodie-bag" list="navurls" value={l.url} onChange={e => patchLink(i, { url: e.target.value })} />
                  <label className="check"><input type="checkbox" checked={!!l.new_tab} onChange={e => patchLink(i, { new_tab: e.target.checked })} /> Tab baru</label>
                  <div className="mini">
                    <button type="button" aria-label="Naikkan" disabled={i === 0} onClick={() => moveLink(i, -1)}><ChevronUp size={15} /></button>
                    <button type="button" aria-label="Turunkan" disabled={i === links.length - 1} onClick={() => moveLink(i, 1)}><ChevronDown size={15} /></button>
                    <button type="button" className="danger" aria-label="Hapus menu" onClick={() => setLinks(links.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
                  </div>
                </div>
              ))}
              <button type="button" className="navadd" disabled={links.length >= MAX_NAV_LINKS} onClick={() => setLinks([...links, { label: '', url: '', new_tab: false }])}><Plus size={14} /> Tambah menu</button>
            </div>
            <button className="primary" onClick={saveSite} disabled={busy === 'site'}>{busy === 'site' ? <><span className="spin" /> Menyimpan…</> : <><Save size={16} /> Simpan perubahan</>}</button>
            {ship && <div style={{ marginTop: 28 }}><ShippingAdmin supabase={supabase} settingsId={settings.id} initial={ship.v} available={ship.available} notify={notify} explain={explain} refreshSite={refreshSite} /></div>}
          </div>
        ) : (
          <ProductAdmin supabase={supabase} products={products} setProducts={setProducts} notify={notify} upload={upload} explain={explain} refreshSite={refreshSite} globalTiers={normalizeTiers(settings.qty_discounts)} onDirtyChange={setProductsDirty} />
        )}
      </section>
      <Toasts items={toasts} dismiss={dismiss} />
    </main>
  );
}
