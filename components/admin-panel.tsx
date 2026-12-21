'use client';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { NavLink, Product, SiteSettings } from '@/lib/types';
import { LayoutDashboard, ShieldCheck, X, LogOut, Save, Plus, Trash2, Upload, Settings, Package, ExternalLink, FileText, ChevronUp, ChevronDown, LayoutTemplate, ClipboardList, MessagesSquare, Store, MapPin, Info, Image as ImageIcon, Megaphone, Percent, Menu as MenuIcon, Truck, Eye, TicketPercent, Pin } from 'lucide-react';
import BlogAdmin from '@/components/blog-admin';
import OrdersAdmin from '@/components/orders-admin';
import ChatAdmin from '@/components/chat-admin';
import ProductAdmin, { type ProductStatusFilter } from '@/components/product-admin';
import AdminDashboard from '@/components/admin-dashboard';
import VoucherAdmin from '@/components/voucher-admin';
import type { OrderStatus } from '@/lib/orders';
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
import { HomePinEditor } from '@/components/home-pin-editor';
import { normalizePins } from '@/lib/home-rank';
import { normalizeTiers } from '@/lib/discounts';
import { defaultSections, normalizeSections, type PageSections } from '@/lib/sections';

type Tab = 'home' | 'orders' | 'chat' | 'site' | 'pages' | 'products' | 'vouchers' | 'blog';
const NAV: { group: string; items: { key: Tab; label: string; icon: ReactNode; title: string; desc: string }[] }[] = [
  { group: 'Toko', items: [
    { key: 'home', label: 'Ringkasan', icon: <LayoutDashboard />, title: 'Ringkasan', desc: 'Pesanan dan stok yang perlu perhatian hari ini.' },
    { key: 'orders', label: 'Pesanan', icon: <ClipboardList />, title: 'Pesanan Masuk', desc: 'Pantau pembayaran dan proses pesanan dari pembeli.' },
    { key: 'chat', label: 'Live Chat', icon: <MessagesSquare />, title: 'Live Chat', desc: 'Balas pertanyaan pengunjung website secara langsung.' },
    { key: 'products', label: 'Produk & Stok', icon: <Package />, title: 'Katalog Produk', desc: 'Kelola produk, harga, varian, foto, dan stok.' },
    { key: 'vouchers', label: 'Voucher', icon: <TicketPercent />, title: 'Kode Voucher', desc: 'Buat kode diskon persen atau bonus barang gratis yang dipakai pembeli saat checkout.' },
  ] },
  { group: 'Website', items: [
    { key: 'site', label: 'Pengaturan', icon: <Settings />, title: 'Pengaturan Website', desc: 'Identitas toko, kontak, popup promosi, diskon, menu, dan pengiriman.' },
    { key: 'pages', label: 'Konten Halaman', icon: <LayoutTemplate />, title: 'Konten Halaman', desc: 'Atur teks dan foto bagian Cara Pesan, Custom, dan FAQ di beranda.' },
    { key: 'blog', label: 'Blog', icon: <FileText />, title: 'Artikel Blog', desc: 'Tulis dan kelola artikel untuk menarik pengunjung dari Google.' },
  ] },
];
const TAB_INFO = Object.fromEntries(NAV.flatMap(g => g.items).map(i => [i.key, i])) as Record<Tab, (typeof NAV)[number]['items'][number]>;

/** Sub-menu Pengaturan Website. `keys` = kolom site_settings yang diubah di bagian itu (untuk tanda "belum disimpan"). */
const SITE_SECTIONS: { id: string; label: string; icon: ReactNode; keys: (keyof SiteSettings)[] }[] = [
  { id: 'set-identitas', label: 'Identitas & Hero', icon: <Store />, keys: ['company_name', 'tagline', 'hero_title', 'hero_subtitle'] },
  { id: 'set-kontak', label: 'Kontak & Lokasi', icon: <MapPin />, keys: ['whatsapp_number', 'whatsapp_message', 'address', 'google_maps_url'] },
  { id: 'set-tentang', label: 'Tentang & Pembayaran', icon: <Info />, keys: ['about', 'payment_info'] },
  { id: 'set-media', label: 'Gambar & Video', icon: <ImageIcon />, keys: ['hero_image_url', 'hero_video_url'] },
  { id: 'set-promo', label: 'Popup Promosi', icon: <Megaphone />, keys: ['promo_popup'] },
  { id: 'set-diskon', label: 'Diskon Grosir', icon: <Percent />, keys: ['qty_discounts'] },
  { id: 'set-beranda', label: 'Urutan Beranda', icon: <Pin />, keys: ['home_pins'] },
  { id: 'set-menu', label: 'Menu Navigasi', icon: <MenuIcon />, keys: ['nav_links'] },
  { id: 'set-kirim', label: 'Pengiriman', icon: <Truck />, keys: [] },
];
const TABS: Tab[] = ['home', 'orders', 'chat', 'site', 'pages', 'products', 'vouchers', 'blog'];

/** Kartu pengaturan: ikon + judul + penjelasan singkat, lalu isinya. Hanya kartu sub-menu aktif yang tampil. */
function Card({ id, cur, icon, title, desc, children }: { id: string; cur: string; icon: ReactNode; title: string; desc?: ReactNode; children: ReactNode }) {
  return (
    <section className="acard" id={id} aria-labelledby={`${id}-h`} hidden={cur !== id}>
      <div className="acard-head">
        <span className="acard-ic" aria-hidden="true">{icon}</span>
        <div><h2 id={`${id}-h`}>{title}</h2>{desc && <p className="hint">{desc}</p>}</div>
      </div>
      <div className="acard-body">{children}</div>
    </section>
  );
}

/** Satu field: label jelas di atas, keterangan kecil di bawah. */
function Field({ label, help, wide, children }: { label: string; help?: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <label className={wide ? 'afield wide' : 'afield'}>
      <span className="afield-l">{label}</span>
      {children}
      {help && <small>{help}</small>}
    </label>
  );
}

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
  const [tab, setTab] = useState<Tab>('home');
  // Filters handed over from the dashboard; the key remounts the list so the new filter applies.
  const [listInit, setListInit] = useState<{ orders: 'all' | OrderStatus; products: ProductStatusFilter; n: number }>({ orders: 'all', products: 'all', n: 0 });
  const [menuOpen, setMenuOpen] = useState(false);
  // Two-step login status for the banner (null = still checking)
  const [mfaOn, setMfaOn] = useState<boolean | null>(null);
  const [settings, setSettings] = useState<SiteSettings>(demoSettings);
  // Salinan terakhir yang tersimpan, untuk menandai "Belum disimpan" di tab Pengaturan Website
  const [savedSite, setSavedSite] = useState('');
  const [sub, setSub] = useState(SITE_SECTIONS[0].id);
  const [shipDirty, setShipDirty] = useState(false);

  // Menu & sub-menu aktif disimpan di URL (#site/set-kontak) supaya refresh tetap di tempat yang sama
  useEffect(() => {
    const [t, s] = location.hash.slice(1).split('/');
    if (TABS.includes(t as Tab)) setTab(t as Tab);
    if (s && SITE_SECTIONS.some(x => x.id === s)) setSub(s);
  }, []);
  // Di layar sempit menu jadi baris geser: pastikan item yang aktif selalu kelihatan
  useEffect(() => {
    for (const sel of ['.adm-nav .adm-item.sel', '.asetnav button.on']) {
      const el = document.querySelector<HTMLElement>(sel); const bar = el?.parentElement?.closest<HTMLElement>('.adm-nav, .asetnav');
      if (!el || !bar || bar.scrollWidth <= bar.clientWidth) continue;
      const r = el.getBoundingClientRect(), b = bar.getBoundingClientRect();
      bar.scrollTo({ left: bar.scrollLeft + r.left - b.left - (b.width - r.width) / 2 });
    }
  }, [tab, sub]);
  const go = (t: Tab, s = sub) => {
    setTab(t); setSub(s); setMenuOpen(false);
    history.replaceState(null, '', `#${t}${t === 'site' ? `/${s}` : ''}`);
  };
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
  useEffect(() => { supabase.auth.mfa.listFactors().then(({ data }) => setMfaOn(!!data?.totp?.some(f => f.status === 'verified'))).catch(() => setMfaOn(null)); }, [supabase]);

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
          const loaded = { ...demoSettings, ...(siteRow as unknown as SiteSettings), nav_links: normalizeNavLinks(siteRow.nav_links), promo_popup: normalizePromo(siteRow.promo_popup) };
          setSettings(loaded); setSavedSite(JSON.stringify(loaded));
          setSections(normalizeSections(rawSections));
        }
        if (p.data) setProducts(p.data.map(r => ({ ...r, colors: normalizeOptions(r.colors), motifs: normalizeOptions(r.motifs), sizes: normalizeSizes(r.sizes), images: normalizeImages(r.images) })));
        if (b.data) setPosts(b.data);
      } catch (e) { notify(`Gagal memuat data: ${explain(e)}`, 'error'); }
    })();
  }, [supabase, notify]);

  // Peringatan kalau menutup halaman saat masih ada produk yang belum disimpan
  const siteDirty = savedSite !== '' && JSON.stringify(settings) !== savedSite;
  const savedObj = useMemo(() => (savedSite ? JSON.parse(savedSite) as SiteSettings : null), [savedSite]);
  const secDirty = (id: string) => id === 'set-kirim' ? shipDirty
    : !!savedObj && (SITE_SECTIONS.find(s => s.id === id)?.keys ?? []).some(k => JSON.stringify(settings[k] ?? null) !== JSON.stringify(savedObj[k] ?? null));
  useEffect(() => {
    if (!productsDirty && !sectionsDirty && !siteDirty && !shipDirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [productsDirty, sectionsDirty, siteDirty, shipDirty]);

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
        .upsert({ ...clean, ...(clean.home_pins !== undefined ? { home_pins: normalizePins(clean.home_pins) } : {}), qty_discounts: normalizeTiers(clean.qty_discounts), nav_links: navLinks, promo_popup: promo, id: clean.id || undefined, updated_at: new Date().toISOString() }).select().maybeSingle();
      if (error) return notify(`Gagal menyimpan: ${explain(error)}`, 'error');
      if (!data) return notify('Gagal menyimpan: database tidak mengubah data apa pun. Pastikan akun ini terdaftar sebagai admin (security.sql).', 'error');
      const next = { ...clean, qty_discounts: normalizeTiers(clean.qty_discounts), id: data.id ?? clean.id, nav_links: navLinks, promo_popup: promo };
      setSettings(next); setSavedSite(JSON.stringify(next));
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

  const set = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) => setSettings(s => ({ ...s, [k]: v }));
  const info = TAB_INFO[tab];
  const brandImg = safeUrl(settings.hero_image_url);

  return (
    <main className={menuOpen ? 'admin menu-open' : 'admin'}>
      <aside className="adm-side">
        <div className="adm-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" />
          <div><b>Bagus-Bagus</b><small>Panel Admin</small></div>
          <button type="button" className="adm-menu-btn" aria-expanded={menuOpen} aria-controls="adm-drawer" onClick={() => setMenuOpen(o => !o)}>
            {menuOpen ? <X size={20} /> : <MenuIcon size={20} />}<span>{menuOpen ? 'Tutup' : 'Menu'}</span>
          </button>
        </div>
        <div className="adm-drawer" id="adm-drawer">
        <nav className="adm-nav" aria-label="Menu admin">
          {NAV.map(g => (
            <div className="adm-group" key={g.group}>
              <span>{g.group}</span>
              {g.items.map(i => (
                <button key={i.key} type="button" className={tab === i.key ? 'adm-item sel' : 'adm-item'} aria-current={tab === i.key ? 'page' : undefined} onClick={() => go(i.key)}>
                  {i.icon}<span>{i.label}</span>
                  {i.key === 'site' && (siteDirty || shipDirty) && <i className="adm-dot" title="Ada perubahan belum disimpan" />}
                  {i.key === 'pages' && sectionsDirty && <i className="adm-dot" title="Ada perubahan belum disimpan" />}
                  {i.key === 'products' && productsDirty && <i className="adm-dot" title="Ada perubahan belum disimpan" />}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="adm-foot">
          <a className="adm-item" href="/admin/keamanan"><ShieldCheck /><span>Keamanan login</span>{mfaOn === false && <i className="adm-dot" title="Verifikasi 2 langkah belum aktif" />}</a>
          <a className="adm-item" href="/" target="_blank" rel="noopener noreferrer"><ExternalLink /><span>Lihat Website</span></a>
          <button type="button" className="adm-item out" onClick={async () => { await supabase.auth.signOut(); location.href = '/admin/login'; }}><LogOut /><span>Logout</span></button>
        </div>
        </div>
      </aside>
      {menuOpen && <button type="button" className="adm-scrim" aria-label="Tutup menu" onClick={() => setMenuOpen(false)} />}

      <section className="admincontent">
        {mfaOn === false && (
          <div className="mfa-banner" role="note">
            <span><b>Verifikasi 2 langkah belum aktif.</b> Pasang sekarang supaya login admin butuh kode dari HP, bukan password saja.</span>
            <a className="primary" href="/admin/keamanan">Pasang sekarang</a>
          </div>
        )}
        <header className="adm-head">
          <span className="kicker">CONTROL CENTER</span>
          <h1>{info.title}</h1>
          <p className="adm-desc">{info.desc}</p>
        </header>

        {/* Live Chat selalu terpasang (disembunyikan saja) supaya status ONLINE & notifikasi chat tetap jalan saat admin membuka menu lain */}
        <div hidden={tab !== 'chat'}><ChatAdmin supabase={supabase} notify={notify} active={tab === 'chat'} /></div>
        {tab === 'home' ? (
          <AdminDashboard supabase={supabase} products={products}
            openOrders={f => { setListInit(x => ({ ...x, orders: f, n: x.n + 1 })); go('orders'); }}
            openProducts={f => { setListInit(x => ({ ...x, products: f, n: x.n + 1 })); go('products'); }} />
        ) : tab === 'orders' ? <OrdersAdmin key={`o${listInit.n}`} supabase={supabase} notify={notify} initialFilter={listInit.orders} /> : tab === 'chat' ? null : tab === 'vouchers' ? <VoucherAdmin supabase={supabase} products={products} notify={notify} waNumber={settings.whatsapp_number} /> : tab === 'blog' ? <BlogAdmin notify={notify} /> : tab === 'pages' ? (
          <SectionsAdmin sections={sections} onChange={s => { setSections(s); setSectionsDirty(true); }} upload={f => upload(f, 'sections', 'tombol "Simpan perubahan" di bawah')} onSave={saveSections} saving={busy === 'sections'} dirty={sectionsDirty} />
        ) : tab === 'site' ? (
          <div className="siteset">
            <nav className="asetnav" aria-label="Bagian pengaturan">
              {SITE_SECTIONS.map(s => (
                <button key={s.id} type="button" className={sub === s.id ? 'on' : ''} aria-current={sub === s.id ? 'page' : undefined} onClick={() => { go('site', s.id); window.scrollTo({ top: 0 }); }}>
                  {s.icon}<span>{s.label}</span>{secDirty(s.id) && <i className="adm-dot" title="Belum disimpan" />}
                </button>
              ))}
            </nav>

            <div className="siteset-main">
              <Card cur={sub} id="set-identitas" icon={<Store />} title="Identitas & Hero" desc="Nama toko dan teks besar yang pertama kali dilihat pengunjung di beranda.">
                <div className="agrid">
                  <Field label="Nama perusahaan"><input value={settings.company_name} onChange={e => set('company_name', e.target.value)} /></Field>
                  <Field label="Tagline" help="Kalimat pendek di bawah nama toko."><input value={settings.tagline} onChange={e => set('tagline', e.target.value)} /></Field>
                  <Field label="Judul utama (hero)" wide><input value={settings.hero_title} onChange={e => set('hero_title', e.target.value)} /></Field>
                  <Field label="Subjudul hero" help="Kalimat penjelas di bawah judul utama." wide><textarea rows={2} className="short" value={settings.hero_subtitle} onChange={e => set('hero_subtitle', e.target.value)} /></Field>
                </div>
              </Card>

              <Card cur={sub} id="set-kontak" icon={<MapPin />} title="Kontak & Lokasi" desc="Dipakai untuk tombol WhatsApp, peta, dan data lokasi toko di Google.">
                <div className="agrid">
                  <Field label="Nomor WhatsApp" help="Format internasional tanpa + atau spasi, contoh 6281234567890."><input inputMode="tel" value={settings.whatsapp_number} onChange={e => set('whatsapp_number', e.target.value)} /></Field>
                  <Field label="Pesan awal WhatsApp" help="Teks yang otomatis terisi saat pembeli klik tombol WhatsApp."><textarea rows={2} className="short" value={settings.whatsapp_message} onChange={e => set('whatsapp_message', e.target.value)} /></Field>
                  <Field label="Alamat" help="Tulis lengkap: jalan, kecamatan, kota, provinsi. Penting untuk pencarian lokal di Google." wide><input value={settings.address} onChange={e => set('address', e.target.value)} /></Field>
                  <Field label="Link Google Maps" help="Salin dari tombol Bagikan di Google Maps." wide><input type="url" placeholder="https://maps.app.goo.gl/…" value={settings.google_maps_url} onChange={e => set('google_maps_url', e.target.value)} /></Field>
                </div>
              </Card>

              <Card cur={sub} id="set-tentang" icon={<Info />} title="Tentang & Pembayaran" desc="Deskripsi toko dan cara pembayaran yang dilihat pembeli.">
                <Field label="Tentang toko" help="Tampil di halaman Tentang Kami dan dipakai sebagai deskripsi toko untuk Google."><textarea rows={4} value={settings.about} onChange={e => set('about', e.target.value)} /></Field>
                <Field label="Info pembayaran / rekening transfer" help="Tampil di halaman pesanan customer."><textarea rows={4} placeholder={'Contoh:\nBCA 1234567890 a.n. PT. Dinamika Abadi Indonesia\nMandiri 0987654321 a.n. PT. Dinamika Abadi Indonesia'} value={settings.payment_info} onChange={e => set('payment_info', e.target.value)} /></Field>
              </Card>

              <Card cur={sub} id="set-media" icon={<ImageIcon />} title="Gambar & Video" desc="Gambar brand untuk hasil pencarian Google dan video hero (opsional).">
                <div className="amedia">
                  <div className="amedia-thumb">{brandImg ? <img src={brandImg} alt="Pratinjau gambar brand" /> : <ImageIcon aria-hidden="true" />}</div>
                  <div className="amedia-fields">
                    <Field label="Gambar brand untuk Google" help="Opsional, tidak tampil di beranda."><input type="url" placeholder="https://…" value={settings.hero_image_url} onChange={e => set('hero_image_url', e.target.value)} /></Field>
                    <div className="abtns">
                      <label className="navadd upload-btn"><Upload size={15} /> Upload gambar<input type="file" hidden accept="image/jpeg,image/png,image/webp,image/avif" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const url = await upload(f, 'hero', 'tombol "Simpan perubahan" di bawah'); if (url) set('hero_image_url', url); }} /></label>
                      {settings.hero_image_url && <button type="button" className="navadd dangerbtn" onClick={() => set('hero_image_url', '')}><Trash2 size={14} /> Hapus gambar</button>}
                    </div>
                  </div>
                </div>
                <Field label="Video hero (link MP4)" help="Opsional. Kosongkan kalau tidak dipakai."><input type="url" placeholder="https://…/video.mp4" value={settings.hero_video_url} onChange={e => set('hero_video_url', e.target.value)} /></Field>
              </Card>

              <Card cur={sub} id="set-promo" icon={<Megaphone />} title="Popup Promosi" desc="Muncul saat pengunjung membuka website dan bisa ditutup dengan tombol X. Setelah ditutup tidak muncul lagi di sesi yang sama, kecuali isinya kamu ganti.">
                <label className="atoggle"><input type="checkbox" checked={promo.enabled} onChange={e => setPromo({ enabled: e.target.checked })} /><span><b>Tampilkan popup promosi</b><small>{promo.enabled ? 'Aktif di website' : 'Tidak tampil di website'}</small></span></label>
                <div className="apromo">
                  <div className="apromo-img">
                    {promo.image_url ? <img src={promo.image_url} alt="Pratinjau gambar popup" /> : <div className="promoempty">Belum ada gambar</div>}
                    <div className="abtns">
                      <label className="navadd upload-btn"><Upload size={15} /> {promo.image_url ? 'Ganti' : 'Upload'}<input type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; const url = await upload(f, 'promo', 'tombol "Simpan perubahan" di bawah'); if (url) setPromo({ image_url: url }); }} /></label>
                      {promo.image_url && <button type="button" className="navadd dangerbtn" aria-label="Hapus gambar popup" onClick={() => setPromo({ image_url: '' })}><Trash2 size={14} /></button>}
                    </div>
                  </div>
                  <div className="apromo-fields">
                    <Field label="Judul (opsional)"><input type="text" maxLength={80} placeholder="Diskon 20% untuk order pertama" value={promo.title} onChange={e => setPromo({ title: e.target.value })} /></Field>
                    <Field label="Teks (opsional)"><textarea maxLength={500} rows={3} placeholder="Tulis detail promo di sini…" value={promo.text} onChange={e => setPromo({ text: e.target.value })} /></Field>
                    <div className="agrid">
                      <Field label="Teks tombol (opsional)"><input type="text" maxLength={24} placeholder="Lihat promo" value={promo.button_label} onChange={e => setPromo({ button_label: e.target.value })} /></Field>
                      <Field label="Link tombol"><input type="text" placeholder="/#produk atau https://…" list="navurls" value={promo.button_url} onChange={e => setPromo({ button_url: e.target.value })} /></Field>
                    </div>
                    <button type="button" className="navadd" onClick={() => setPreviewPromo(true)} disabled={!promoHasContent(normalizePromo(promo))}><Eye size={14} /> Pratinjau popup</button>
                  </div>
                </div>
                {previewPromo && <PromoModal promo={normalizePromo({ ...promo, enabled: true })} onClose={() => setPreviewPromo(false)} />}
              </Card>

              <Card cur={sub} id="set-diskon" icon={<Percent />} title="Diskon Bertingkat (Grosir)" desc={<>Berlaku untuk semua produk, dihitung per varian (warna/ukuran/motif yang sama). Produk tertentu bisa diberi tier khusus atau tanpa diskon di menu Produk &amp; Stok. Harga final dihitung ulang di server saat pesanan dibuat.</>}>
                <TierRows tiers={settings.qty_discounts ?? []} onChange={t => setSettings(s => ({ ...s, qty_discounts: t }))} />
              </Card>

              <Card cur={sub} id="set-beranda" icon={<Pin />} title="Urutan Produk di Beranda" desc={<>Produk yang di-pin selalu tampil paling depan di bagian <b>Produk ready stock</b>, urut sesuai daftar ini. Produk lain diurutkan otomatis tiap hari: yang paling sering dibuka pembeli naik ke atas, ditambah sedikit acak supaya produk lain ikut kebagian tampil.</>}>
                <HomePinEditor products={products} pins={normalizePins(settings.home_pins)} onChange={home_pins => setSettings(s => ({ ...s, home_pins }))} />
              </Card>

              <Card cur={sub} id="set-menu" icon={<MenuIcon />} title="Menu Navigasi" desc={<>Menu di bagian atas website. Isi link dengan <code>/custom</code>, <code>/faq</code>, <code>/kontak</code>, <code>/blog/nama-artikel</code>, atau <code>https://…</code> untuk link luar.</>}>
                <datalist id="navurls">{NAV_SUGGESTIONS.map(u => <option key={u} value={u} />)}{posts.map(p => <option key={p.slug} value={`/blog/${p.slug}`} label={p.title} />)}</datalist>
                <div className="navedit">
                  {links.length === 0 && <p className="hint">Belum ada menu, navbar akan kosong.</p>}
                  {links.length > 0 && <div className="navrow navrow-head" aria-hidden="true"><span>Nama menu</span><span>Link</span><span /><span /></div>}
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
              </Card>

              <div className={siteDirty ? 'asavebar dirty' : 'asavebar'} role="region" aria-label="Simpan pengaturan website" hidden={sub === 'set-kirim'}>
                <div className="asavebar-info"><i className={siteDirty ? 'dot dirty' : 'dot'} aria-hidden="true" />{siteDirty ? 'Ada perubahan yang belum disimpan' : 'Semua perubahan tersimpan'}</div>
                <button className="primary" onClick={saveSite} disabled={busy === 'site'}>{busy === 'site' ? <><span className="spin" /> Menyimpan…</> : <><Save size={16} /> Simpan perubahan</>}</button>
              </div>

              {/* Pengiriman ikut di kolom kanan (dulu jatuh ke bawah menu kiri) */}
              {sub === 'set-kirim' && !ship && <div className="acard"><div className="acard-body"><p className="hint">Pengaturan pengiriman belum termuat. Muat ulang halaman kalau tulisan ini tidak berubah.</p></div></div>}
              {ship && <div className="siteset-ship" hidden={sub !== 'set-kirim'}><ShippingAdmin onDirtyChange={setShipDirty} supabase={supabase} settingsId={settings.id} initial={ship.v} available={ship.available} notify={notify} explain={explain} refreshSite={refreshSite} /></div>}
            </div>
          </div>
        ) : (
          <ProductAdmin key={`p${listInit.n}`} initialStatus={listInit.products} supabase={supabase} products={products} setProducts={setProducts} notify={notify} upload={upload} explain={explain} refreshSite={refreshSite} globalTiers={normalizeTiers(settings.qty_discounts)} onDirtyChange={setProductsDirty} />
        )}
      </section>
      <Toasts items={toasts} dismiss={dismiss} />
    </main>
  );
}
