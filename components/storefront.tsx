import { ArrowRight, MessageCircle, Search } from 'lucide-react';
import type { Product, SiteSettings } from '@/lib/types';
import { money } from '@/lib/format';
import { waLink } from '@/lib/wa';
import { responsiveImg } from '@/lib/img';
import PromoPopup from '@/components/promo-popup';
import { FaqSectionView, HowtoSection } from '@/components/page-sections';
import type { PageSections } from '@/lib/sections';
import { StoreShell, catalogMoq, MIN_REAL_PRICE } from '@/components/site-chrome';
import { ContactSection, SABLON_EXAMPLES, SABLON_PRICE } from '@/components/subpages';
import HomeCatalog, { type CatalogTab } from '@/components/home-catalog';
import { categories as categoryInfo } from '@/lib/categories';
import { onlinePayReady } from '@/lib/payments';
import { toCard } from '@/lib/catalog';
import { AREA_LINKS, AREA_LINKS_KOTA } from '@/lib/landing-pages';
import { normalizeShipSettings } from '@/lib/shipping';

const num = (n: number) => n.toLocaleString('id-ID');
const PER_TAB = 10;

/**
 * Homepage, product first: a compact intro with search, then the catalog with category tabs,
 * then short practical blocks (how to order, printing prices, shipping and payment, FAQ, areas, contact).
 * Server component; only the catalog tabs and the promo popup ship JavaScript.
 * Every number comes from the product data or from shared constants.
 */
export default function Storefront({ settings, products, sections, checkout }: { settings: SiteSettings; products: Product[]; sections: PageSections; checkout: boolean }) {
  const wa = waLink(settings);
  const payOnline = checkout && onlinePayReady();
  const cards = products.map(toCard);
  const minMoq = catalogMoq(products) ?? 0;
  const pickup = normalizeShipSettings((settings as unknown as { shipping_settings?: unknown }).shipping_settings).pickup.enabled;
  const sellable = (c: (typeof cards)[number]) => c.price >= MIN_REAL_PRICE && !c.soldOut && !!c.image;

  const cats = Object.entries(categoryInfo)
    .map(([slug, c]) => ({ slug, name: c.name, list: cards.filter(p => p.category === c.name) }))
    .filter(c => c.list.length);

  // "Semua" mixes categories round-robin so one category doesn't fill the first rows.
  const pools = cats.map(c => c.list.filter(sellable));
  const mixed: typeof cards = [];
  for (let i = 0; mixed.length < PER_TAB && pools.some(p => p[i]); i++) pools.forEach(p => { if (p[i] && mixed.length < PER_TAB) mixed.push(p[i]); });
  const tabs: CatalogTab[] = [
    { key: 'all', label: 'Semua', href: '/produk', total: cards.length, items: mixed },
    ...cats.map(c => ({ key: c.slug, label: c.name, href: `/kategori/${c.slug}`, total: c.list.length, items: c.list.filter(sellable).slice(0, PER_TAB) })),
  ];

  // Intro photos: two per category where possible, none repeated from the catalog grid below.
  const firstRow = new Set(tabs.flatMap(t => t.items).map(p => p.id));
  const intro = cats.flatMap(c => c.list.filter(p => sellable(p) && !firstRow.has(p.id)).slice(0, 2)).slice(0, 4);

  return (
    <StoreShell settings={settings} checkout={checkout} moq={minMoq || undefined}>
      <main id="top" className="home v3">
        <span id="konten" tabIndex={-1} />

        {/* ---------- Intro ---------- */}
        <section className="container v3-intro" aria-labelledby="hero-title">
          <div className="v3-intro-copy">
            <h1 id="hero-title">{settings.hero_title}</h1>
            <p className="v3-lead">{settings.hero_subtitle}</p>
            <form className="v3-search" action="/produk" method="get" role="search">
              <Search size={18} aria-hidden="true" />
              <input type="search" name="q" placeholder="Cari nama produk, motif, atau kode SKU" aria-label="Cari produk" maxLength={60} enterKeyHint="search" />
              <button type="submit" className="btn btn-primary">Cari</button>
            </form>
            <div className="v3-cta">
              <a className="btn btn-primary" href="#produk">Lihat produk <ArrowRight size={16} aria-hidden="true" /></a>
              <a className="btn btn-wa" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true" /> Chat WhatsApp</a>
            </div>
          </div>
          {intro.length === 4 && (
            <div className="v3-intro-pics" aria-hidden="true">
              {intro.map((p, i) => (
                <a key={p.id} href={`/produk/${p.slug}`} tabIndex={-1} className="v3-pic">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img {...responsiveImg(p.image, [256, 384, 640], '(max-width: 899px) 45vw, 280px')} alt="" width={600} height={600} loading={i < 2 ? 'eager' : 'lazy'} decoding="async" {...(i === 0 ? { fetchPriority: 'high' as const } : {})} />
                </a>
              ))}
            </div>
          )}
        </section>

        {/* ---------- Store facts ---------- */}
        <div className="container">
          <dl className="v3-facts">
            {minMoq > 0 && <div><dt>Minimal order</dt><dd className="num">{num(minMoq)} pcs per produk</dd></div>}
            <div><dt>Sablon logo</dt><dd className="num">{money(SABLON_PRICE)} per warna per sisi</dd></div>
            <div><dt>Gudang</dt><dd>{settings.address}, Tangerang</dd></div>
            <div><dt>Pembayaran</dt><dd>{payOnline ? 'Transfer VA, QRIS, minimarket' : 'Dikonfirmasi admin'}</dd></div>
          </dl>
        </div>

        {/* ---------- Catalog ---------- */}
        <section id="produk" className="container v3-sec" aria-labelledby="produk-title" data-reveal>
          <div className="v3-head">
            <h2 id="produk-title">Produk ready stock</h2>
            <a className="seclink" href="/produk">Semua produk <ArrowRight size={16} aria-hidden="true" /></a>
          </div>
          <HomeCatalog tabs={tabs} />
        </section>

        {/* ---------- How to order ---------- */}
        {sections.howto.enabled && <HowtoSection s={sections.howto} />}

        {/* ---------- Custom printing: copy + real price table ---------- */}
        {sections.custom.enabled && (
          <section id="custom" className="container v3-sec v3-custom" aria-labelledby="custom-title" data-reveal>
            <div className="v3-custom-copy">
              <h2 id="custom-title">{sections.custom.title}</h2>
              {sections.custom.text && <p>{sections.custom.text}</p>}
              {sections.custom.checks.length > 0 && <p className="v3-custom-checks">{sections.custom.checks.join(' · ')}</p>}
              <div className="v3-cta">
                <a className="btn btn-primary" href="/custom">Detail custom <ArrowRight size={16} aria-hidden="true" /></a>
                <a className="btn btn-wa" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true" /> Konsultasi</a>
              </div>
            </div>
            <table className="v3-table">
              <caption>Harga sablon per tas</caption>
              <tbody>
                {SABLON_EXAMPLES.map(([label, w, s]) => <tr key={label}><th scope="row">{label}</th><td className="num">{money(SABLON_PRICE * w * s)}</td></tr>)}
              </tbody>
              <tfoot><tr><td colSpan={2}>Ditambah harga tasnya. Harga akhir dikonfirmasi admin sesuai area sablon dan jumlah.</td></tr></tfoot>
            </table>
          </section>
        )}

        {/* ---------- Shipping and payment ---------- */}
        <section className="container v3-sec v3-ship" aria-labelledby="ship-title" data-reveal>
          <h2 id="ship-title">Pengiriman dan pembayaran</h2>
          <dl className="v3-ship-list">
            <div><dt>Dikirim dari</dt><dd>{settings.address}, Tangerang.{pickup && ' Bisa juga ambil sendiri di gudang.'}</dd></div>
            <div><dt>Ongkir</dt><dd>Dihitung otomatis saat checkout sesuai alamat dan kurir. Berat dihitung 30 g per pcs.</dd></div>
            <div><dt>Pembayaran</dt><dd>{payOnline ? 'Virtual Account bank, QRIS, atau bayar di Indomaret dan Alfamart.' : settings.payment_info}</dd></div>
            <div><dt>Jangkauan</dt><dd>Seluruh Indonesia. Untuk Jabodetabek lihat halaman area di bawah.</dd></div>
          </dl>
        </section>

        {sections.faq.enabled && <FaqSectionView s={sections.faq} settings={settings} />}

        {/* ---------- Service areas (local SEO) ---------- */}
        <section className="container v3-sec v3-areas" aria-labelledby="areas-title">
          <h2 id="areas-title">Area layanan</h2>
          <p>Bagus-Bagus adalah supplier goodie bag dengan gudang di Tangerang. Kami menyediakan tas spunbond, paperbag, dan coolerbag ready stock maupun custom sablon logo untuk kantor, sekolah, kampus, event, dan UMKM di Tangerang, Tangerang Selatan, Jakarta, Bekasi, Depok, dan Bogor, serta mengirim ke kota-kota lain di seluruh Indonesia seperti Bandung, Surabaya, Semarang, Jogja, Bali, Medan, dan Makassar.</p>
          <ul className="v3-links">
            {[...AREA_LINKS, ...AREA_LINKS_KOTA].map(a => <li key={a.href}><a href={a.href}>Goodie bag {a.label}</a></li>)}
            <li><a href="/goodie-bag-murah">Goodie bag murah</a></li>
            <li><a href="/tas-seminar-kit">Tas seminar kit</a></li>
            <li><a href="/area-layanan">Semua area layanan</a></li>
          </ul>
        </section>

        <ContactSection settings={settings} minMoq={minMoq} />
      </main>

      <PromoPopup promo={settings.promo_popup} />
    </StoreShell>
  );
}
