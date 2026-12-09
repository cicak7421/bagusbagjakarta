import { ArrowRight, MapPin, MessageCircle } from 'lucide-react';
import type { Product, SiteSettings } from '@/lib/types';
import { money } from '@/lib/format';
import { waLink } from '@/lib/wa';
import { responsiveImg } from '@/lib/img';
import PromoPopup from '@/components/promo-popup';
import { CustomSectionView, FaqSectionView, HowtoSection } from '@/components/page-sections';
import type { PageSections } from '@/lib/sections';
import { StoreShell, catalogMoq, MIN_REAL_PRICE } from '@/components/site-chrome';
import { SABLON_PRICE } from '@/components/subpages';
import { AboutSection, ContactSection } from '@/components/subpages';
import { ProductCard } from '@/components/product-card';
import { categories as categoryInfo } from '@/lib/categories';
import { onlinePayReady } from '@/lib/payments';
import { toCard } from '@/lib/catalog';
import { AREA_LINKS } from '@/lib/landing-pages';
import { normalizeTiers } from '@/lib/discounts';

const num = (n: number) => n.toLocaleString('id-ID');

/**
 * Beranda toko. Komponen SERVER: HTML lengkap langsung dikirim, JavaScript hanya untuk popup & keranjang.
 * Katalog lengkap dengan pencarian dan filter ada di /produk.
 *
 * Urutan: hero, garis fakta, kategori, rak produk, cara pesan, custom, tentang, FAQ, kontak.
 * Gayanya ada di app/home.css (semua di bawah .toko). Semua angka di halaman ini dihitung dari data produk.
 */
export default function Storefront({ settings, products, sections, checkout }: { settings: SiteSettings; products: Product[]; sections: PageSections; checkout: boolean }) {
  const wa = waLink(settings);
  const qris = checkout && onlinePayReady();
  const total = products.length;

  const cards = products.map(toCard);
  const priced = cards.filter(c => c.price >= MIN_REAL_PRICE);
  const cheapest = priced.length ? priced.reduce((a, b) => (b.price < a.price ? b : a)) : null;
  // Minimum order terkecil di katalog (angka yang sama dipakai strip atas di semua halaman)
  const minMoq = catalogMoq(products) ?? 0;

  const cats = Object.entries(categoryInfo)
    .map(([slug, c]) => { const list = cards.filter(p => p.category === c.name); const pr = list.filter(p => p.price >= MIN_REAL_PRICE).map(p => p.price); return { slug, name: c.name, desc: c.desc, list, from: pr.length ? Math.min(...pr) : 0 }; })
    .filter(c => c.list.length);

  // Hero collage: one in-stock product photo per category (falls back to the abstract art when there are too few)
  const heroPics = cats.map(c => c.list.find(p => p.image && p.price >= MIN_REAL_PRICE && !p.soldOut)).filter((p): p is NonNullable<typeof p> => !!p).slice(0, 3);

  // Photos are shared out so no product shows twice on the homepage: hero, racks, then category tiles.
  const used = new Set<string>(heroPics.map(p => p.id));

  const racks = cats
    .map(c => ({ ...c, items: c.list.filter(p => p.price > 0 && !p.soldOut && p.image && !used.has(p.id)).slice(0, 4) }))
    .filter(r => r.items.length);
  racks.forEach(r => r.items.forEach(p => used.add(p.id)));
  const fallbackRack = racks.length ? [] : cards.slice(0, 8);

  const tiles = cats.map(c => {
    const withImg = c.list.filter(p => p.image);
    const pics = [...withImg.filter(p => !used.has(p.id)), ...withImg.filter(p => used.has(p.id))].slice(0, 3);
    pics.forEach(p => used.add(p.id));
    return { ...c, pics };
  });

  const maxDiscount = normalizeTiers(settings.qty_discounts).reduce((m, t) => Math.max(m, t.percent), 0);

  const customOn = sections.custom.enabled;

  return (
    <StoreShell settings={settings} checkout={checkout} cta={false} moq={minMoq || undefined}>
      <main id="top" className="home">
        <span id="konten" tabIndex={-1} />

        {/* ---------- Hero: copy on the left, a collage of real product photos on the right ---------- */}
        <section className="container bb-hero" aria-labelledby="hero-title">
          <div className="bb-hero-copy">
            <p className="bb-eyebrow">Gudang goodie bag di Tangerang</p>
            <h1 id="hero-title" className="bb-hero-title">{settings.hero_title}</h1>
            <p className="bb-hero-lead">{settings.hero_subtitle}</p>
            <div className="bb-hero-cta">
              <a className="btn btn-lg btn-primary" href="/produk">Lihat katalog <ArrowRight size={18} aria-hidden="true" /></a>
              <a className="btn btn-lg btn-outline" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Tanya lewat WhatsApp</a>
            </div>
            <dl className="bb-hero-facts">
              <div><dt>Desain ready stock</dt><dd className="num"><span data-countup={total}>{num(total)}</span></dd></div>
              {cheapest && <div><dt>Harga mulai</dt><dd className="num">Rp <span data-countup={cheapest.price}>{num(cheapest.price)}</span><small>/pcs</small></dd></div>}
              {minMoq > 0 && <div><dt>Minimal order</dt><dd className="num"><span data-countup={minMoq}>{num(minMoq)}</span><small> pcs</small></dd></div>}
              {maxDiscount > 0 && <div><dt>Diskon grosir</dt><dd className="num">s.d. {maxDiscount}%</dd></div>}
            </dl>
          </div>
          {heroPics.length >= 3 ? (
            <div className="bb-hero-art" aria-hidden="true" data-parallax>
              {heroPics.map((p, i) => (
                <a key={p.id} className={`bb-hero-pic bb-hero-pic--${i + 1}`} href={`/produk/${p.slug}`} tabIndex={-1} {...(i === 0 ? { 'data-rv-skip': '' } : {})}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img {...responsiveImg(p.image, [384, 640, 828], i === 0 ? '(max-width: 899px) 60vw, 420px' : '(max-width: 899px) 40vw, 260px')} alt="" width={600} height={600} loading={i === 0 ? 'eager' : 'lazy'} decoding="async" {...(i === 0 ? { fetchPriority: 'high' as const } : {})} />
                  {i === 0 && <span className="bb-hero-tag"><b>{p.name}</b><span className="num">{money(p.price)} /pcs</span></span>}
                </a>
              ))}
            </div>
          ) : null}
        </section>

        <p className="container bb-hero-note">
          <span>Sablon logo mulai <b className="num">{money(SABLON_PRICE)}</b> per warna per sisi</span>
          <span>{qris ? 'Bisa bayar QRIS, VA, atau di minimarket' : checkout ? 'Checkout langsung di website' : 'Pesan dibantu admin lewat WhatsApp'}</span>
          <span>Kirim ke seluruh Indonesia</span>
        </p>

        {/* ---------- Categories: one wide tile and two narrow ones ---------- */}
        {tiles.length > 0 && (
          <section className="container sec bb-cats" aria-labelledby="kategori-title" data-reveal>
            <div className="bb-head">
              <h2 id="kategori-title">Pilih bahannya dulu</h2>
              <p>Tiga jenis tas yang paling sering dipesan untuk acara, toko, dan kantor.</p>
            </div>
            <div className="bb-cat-grid" data-count={tiles.length}>
              {tiles.map(c => (
                <a className="bb-cat" key={c.slug} href={`/kategori/${c.slug}`}>
                  <span className="bb-cat-ph">
                    {c.pics[0] && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img {...responsiveImg(c.pics[0].image, [384, 640, 828], '(max-width: 639px) 90vw, (max-width: 1199px) 45vw, 560px')} alt="" width={600} height={600} loading="lazy" decoding="async" />
                    )}
                  </span>
                  <span className="bb-cat-body">
                    <span className="bb-cat-name">{c.name}</span>
                    <span className="bb-cat-desc">{c.desc}</span>
                    <span className="bb-cat-fact num">{num(c.list.length)} desain{c.from > 0 && <> · mulai {money(c.from)}/pcs</>} <ArrowRight size={16} aria-hidden="true" /></span>
                  </span>
                </a>
              ))}
            </div>
            {customOn && <p className="bb-cats-more">Punya logo atau ukuran sendiri? <a href="#custom">Lihat cara pesan custom</a></p>}
          </section>
        )}

        {/* ---------- Produk: satu rak per kategori ---------- */}
        <section id="produk" className="container sec bb-racks" aria-labelledby="produk-title" data-reveal>
          <div className="sechead">
            <div className="bb-head">
              <h2 id="produk-title">Ready stock di gudang</h2>
              <p>Harga per pcs dan sisa stok tertulis di tiap produk.</p>
            </div>
            <a className="seclink" href="/produk">Lihat semua {num(total)} produk <ArrowRight size={16} aria-hidden="true" /></a>
          </div>
          {racks.map(r => (
            <div className="rack" key={r.slug}>
              <div className="rack-head">
                <h3>{r.name}</h3>
                <span className="rack-count num">{num(r.list.length)} desain</span>
                <a className="seclink" href={`/kategori/${r.slug}`} aria-label={`Lihat semua goodie bag ${r.name.toLowerCase()}`}>Lihat semua <ArrowRight size={16} aria-hidden="true" /></a>
              </div>
              <div className="rack-row">{r.items.map(p => <ProductCard key={p.id} p={p} priority={false} />)}</div>
            </div>
          ))}
          {fallbackRack.length > 0 && (
            <div className="rack">
              <div className="rack-row rack-row--wrap">{fallbackRack.map(p => <ProductCard key={p.id} p={p} priority={false} />)}</div>
            </div>
          )}
          <div className="rack-foot"><a className="btn btn-outline" href="/produk">Buka katalog lengkap <ArrowRight size={18} aria-hidden="true" /></a></div>
        </section>

        <div className="bb-band">
          {sections.howto.enabled && <HowtoSection s={sections.howto} />}
          {customOn && <CustomSectionView s={sections.custom} settings={settings} />}
        </div>

        <AboutSection settings={settings} total={total} minMoq={minMoq} />

        {sections.faq.enabled && <FaqSectionView s={sections.faq} settings={settings} />}

        {/* ---------- Area layanan (SEO lokal) ---------- */}
        <section className="container sec areas bb-areas" aria-labelledby="areas-title">
                    <h2 id="areas-title">Supplier goodie bag di Tangerang untuk Jabodetabek</h2>
          <p>Bagus-Bagus adalah supplier goodie bag dengan gudang di Tangerang. Kami menyediakan tas spunbond, paperbag, dan coolerbag ready stock maupun custom sablon logo untuk kantor, sekolah, kampus, event, dan UMKM di Tangerang, Tangerang Selatan, Jakarta, Bekasi, Depok, dan Bogor, serta mengirim ke seluruh Indonesia.</p>
          <ul className="areas-links">
            {AREA_LINKS.map(a => <li key={a.href}><a href={a.href}><MapPin size={16} aria-hidden="true" /> Goodie bag {a.label}</a></li>)}
            <li><a href="/goodie-bag-murah">Goodie bag murah</a></li>
            <li><a href="/tas-seminar-kit">Tas seminar kit</a></li>
          </ul>
        </section>

        <ContactSection settings={settings} minMoq={minMoq} />
      </main>

      <PromoPopup promo={settings.promo_popup} />
    </StoreShell>
  );
}
