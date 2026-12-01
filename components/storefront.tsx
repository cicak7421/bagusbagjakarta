import { ArrowRight, BadgeCheck, MapPin, MessageCircle, PackageCheck, PenLine, QrCode, ShoppingBag } from 'lucide-react';
import type { Product, SiteSettings } from '@/lib/types';
import { money } from '@/lib/format';
import { waLink } from '@/lib/wa';
import { safeUrl } from '@/lib/safe';
import { responsiveImg } from '@/lib/img';
import { mapEmbedSrc } from '@/lib/maps';
import PromoPopup from '@/components/promo-popup';
import { CustomSectionView, FaqSectionView, HowtoSection } from '@/components/page-sections';
import type { PageSections } from '@/lib/sections';
import { LogoMark, StoreShell, catalogMoq, formatWa } from '@/components/site-chrome';
import { ProductCard } from '@/components/product-card';
import { categories as categoryInfo } from '@/lib/categories';
import { qrisReady } from '@/lib/payments';
import { toCard, type CardProduct } from '@/lib/catalog';
import { BRAND } from '@/lib/site';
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
  const waText = formatWa(settings.whatsapp_number);
  const hero = safeUrl(settings.hero_image_url);
  const mapsUrl = safeUrl(settings.google_maps_url);
  const qris = checkout && qrisReady();
  const total = products.length;

  const cards = products.map(toCard);
  const priced = cards.filter(c => c.price > 0);
  const cheapest = priced.length ? priced.reduce((a, b) => (b.price < a.price ? b : a)) : null;
  // Minimum order terkecil di katalog (angka yang sama dipakai strip atas di semua halaman)
  const minMoq = catalogMoq(products) ?? 0;

  const cats = Object.entries(categoryInfo)
    .map(([slug, c]) => { const list = cards.filter(p => p.category === c.name); const pr = list.filter(p => p.price > 0).map(p => p.price); return { slug, name: c.name, desc: c.desc, list, from: pr.length ? Math.min(...pr) : 0 }; })
    .filter(c => c.list.length);

  // Foto dibagi supaya tidak ada produk yang tampil dua kali di beranda: hero, lalu rak, lalu ubin kategori, lalu Tentang.
  const heroPicks = cats
    .map(c => ({ c, p: c.list.find(p => p.image && !p.soldOut && p.price > 0) }))
    .filter((x): x is { c: (typeof cats)[number]; p: CardProduct } => !!x.p)
    .slice(0, 3);
  const showArt = heroPicks.length >= 3;
  const used = new Set<string>(showArt ? heroPicks.map(x => x.p.id) : []);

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


  // Judul hero: dua kata terakhir disorot
  const titleWords = settings.hero_title.trim().split(/\s+/);
  const titleTail = titleWords.slice(-2).join(' ');
  const titleHead = titleWords.slice(0, -2).join(' ');
  // Kartu foto hero: satu per kategori (atau foto hero dari admin kalau katalog belum lengkap)
  const heroCards = showArt
    ? heroPicks.map(({ c, p }) => ({ href: `/kategori/${c.slug}`, image: p.image, alt: `${p.name}, goodie bag ${c.name.toLowerCase()}`, label: c.name, from: c.from }))
    : hero ? [{ href: '/produk', image: hero, alt: `Goodie bag dari ${BRAND}`, label: 'Katalog goodie bag', from: 0 }] : [];
  const maxDiscount = normalizeTiers(settings.qty_discounts).reduce((m, t) => Math.max(m, t.percent), 0);

  const customOn = sections.custom.enabled;

  return (
    <StoreShell settings={settings} checkout={checkout} cta={false} moq={minMoq || undefined}>
      <main id="top" className="home">
        <span id="konten" tabIndex={-1} />

        {/* ---------- Hero (panel gelap premium + tumpukan foto produk) ---------- */}
        <section className="container hx" aria-labelledby="hero-title">
          <div className="hx-panel">
            <div className="hx-copy">
              <p className="hx-kicker"><span className="hx-dot" aria-hidden="true" />Supplier goodie bag untuk reseller, event &amp; corporate</p>
              <h1 id="hero-title" className="hx-title">{titleHead}{titleHead && ' '}<span className="hx-hl">{titleTail}</span></h1>
              <p className="hx-lead">{settings.hero_subtitle}</p>
              <div className="hx-cta">
                <a className="btn btn-lg hx-btn-main" href="/produk">Lihat katalog <ArrowRight size={18} aria-hidden="true" /></a>
                <a className="btn btn-lg hx-btn-wa" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Konsultasi gratis</a>
              </div>
              <ul className="hx-trust" aria-label="Keunggulan">
                <li><BadgeCheck size={16} aria-hidden="true" /> Custom logo &amp; motif</li>
                <li><PackageCheck size={16} aria-hidden="true" /> Ready stock{minMoq > 0 ? `, min. ${num(minMoq)} pcs` : ''}</li>
                <li><MapPin size={16} aria-hidden="true" /> Kirim se-Indonesia</li>
              </ul>
              <dl className="hx-stats">
                <div><dt>Desain siap pesan</dt><dd className="num">{num(total)}+</dd></div>
                {cheapest && <div><dt>Harga mulai</dt><dd className="num">{money(cheapest.price)}<em>/pcs</em></dd></div>}
                {maxDiscount > 0 && <div><dt>Diskon grosir</dt><dd className="num">s.d. {maxDiscount}%</dd></div>}
              </dl>
            </div>

            <div className={`hx-art hx-art--${heroCards.length}`} aria-hidden={heroCards.length === 0 ? true : undefined}>
              <span className="hx-glow" aria-hidden="true" />
              {heroCards.map((h, i) => (
                <a className={`hx-tile hx-tile--${i}`} key={h.href + i} href={h.href} tabIndex={i === 0 ? 0 : -1}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    {...responsiveImg(h.image, i === 0 ? [384, 640, 828] : [256, 384, 640], i === 0 ? '(max-width: 639px) 60vw, 26vw' : '(max-width: 639px) 36vw, 16vw')}
                    alt={h.alt} width={800} height={800}
                    {...(i === 0 ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })}
                    decoding="async"
                  />
                  <span className="hx-cap">
                    <b>{h.label}</b>
                    {h.from > 0 && <small className="num">mulai {money(h.from)}</small>}
                  </span>
                  {i === 0 && <span className="hx-go" aria-hidden="true"><ArrowRight size={16} /></span>}
                </a>
              ))}
              {maxDiscount > 0 && <span className="hx-badge" aria-hidden="true"><small>hemat</small><b>{maxDiscount}%</b><small>grosir</small></span>}
            </div>
          </div>
        </section>

        {/* ---------- Garis fakta ---------- */}
        <div className="container">
          <ul className="facts" aria-label="Keunggulan">
            <li><PackageCheck size={20} aria-hidden="true" /><span>Stok tampil langsung per ukuran</span></li>
            <li><BadgeCheck size={20} aria-hidden="true" /><span>Bisa custom logo, motif, ukuran</span></li>
            <li><MapPin size={20} aria-hidden="true" /><span>Dikirim dari {settings.address}</span></li>
            <li>
              {qris ? <QrCode size={20} aria-hidden="true" /> : checkout ? <ShoppingBag size={20} aria-hidden="true" /> : <MessageCircle size={20} aria-hidden="true" />}
              <span>{qris ? 'Bayar QRIS di website' : checkout ? 'Checkout di website' : 'Pesan dibantu lewat WhatsApp'}</span>
            </li>
          </ul>
        </div>

        {/* ---------- Kategori ---------- */}
        {tiles.length > 0 && (
          <section className="container sec" aria-labelledby="kategori-title">
            <div className="sechead">
              <div><p className="seclabel">Kategori</p><h2 id="kategori-title">Belanja per kategori</h2></div>
            </div>
            <div className="tiles" data-count={tiles.length + (customOn ? 1 : 0)}>
              {tiles.map(c => (
                <a className="tile" key={c.slug} href={`/kategori/${c.slug}`}>
                  <div className="tile-ph">
                    {c.pics[0] && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img className="tile-main" {...responsiveImg(c.pics[0].image, [384, 640, 828], '(max-width: 639px) 78vw, (max-width: 1199px) 45vw, 300px')} alt="" width={600} height={600} loading="lazy" decoding="async" />
                    )}
                    {c.pics.length > 1 && (
                      <span className="tile-minis" aria-hidden="true">
                        {c.pics.slice(1).map(p => (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <span className="tile-mini" key={p.id}><img {...responsiveImg(p.image, [256], '56px')} alt="" width={112} height={112} loading="lazy" decoding="async" /></span>
                        ))}
                      </span>
                    )}
                  </div>
                  <div className="tile-body">
                    <h3 className="h-serif">Goodie bag {c.name.toLowerCase()}</h3>
                    <p className="tile-desc">{c.desc}</p>
                    <p className="tile-fact num">{num(c.list.length)} desain{c.from > 0 && <> · mulai {money(c.from)} /pcs</>}</p>
                    <span className="tile-go">Lihat {num(c.list.length)} desain <ArrowRight size={16} aria-hidden="true" /></span>
                  </div>
                </a>
              ))}
              {customOn && (
                <a className="tile tile--custom" href="#custom">
                  <div className="tile-ph">
                    {/* Tas polos dengan area logo kosong: "tempat logo kamu" */}
                    <span className="tile-art" aria-hidden="true">
                      <svg viewBox="0 0 120 120" width="120" height="120" fill="none" focusable="false">
                        <path d="M42 46V36a18 18 0 0 1 36 0v10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                        <path d="M27 44h66a5 5 0 0 1 5 4.5l4.4 50A9 9 0 0 1 93.4 108H26.6a9 9 0 0 1-9-9.5l4.4-50a5 5 0 0 1 5-4.5Z" fill="var(--surface)" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
                        <rect x="38" y="58" width="44" height="34" rx="5" stroke="currentColor" strokeWidth="2" strokeDasharray="5 5" strokeLinecap="round" />
                      </svg>
                      <PenLine size={22} strokeWidth={1.75} />
                    </span>
                  </div>
                  <div className="tile-body">
                    <h3 className="h-serif">Custom logo dan ukuran</h3>
                    <p className="tile-desc">Punya desain sendiri? Logo, motif, dan ukuran bisa disesuaikan.</p>
                    <span className="tile-go">Lihat cara custom <ArrowRight size={16} aria-hidden="true" /></span>
                  </div>
                </a>
              )}
            </div>
          </section>
        )}

        {/* ---------- Produk: satu rak per kategori ---------- */}
        <section id="produk" className="container sec" aria-labelledby="produk-title">
          <div className="sechead">
            <div>
              <p className="seclabel">Katalog</p>
              <h2 id="produk-title">Produk siap pesan</h2>
              <p className="secsub">Harga per pcs dan stok sudah tertera.</p>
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

        {sections.howto.enabled && <HowtoSection s={sections.howto} />}

        {customOn && <CustomSectionView s={sections.custom} settings={settings} />}

        {/* ---------- Tentang: kartu logo perusahaan + teks + keunggulan ---------- */}
        <section id="about" className="about2" aria-labelledby="about-title">
          <div className="container about2-grid">
            <div className="about2-brand">
              <div className="about2-logo"><LogoMark size={88} /></div>
              <p className="about2-name">{BRAND}</p>
              <p className="about2-legal">{settings.company_name}</p>
              {settings.tagline && <p className="about2-tag">{settings.tagline}</p>}
              <dl className="about2-stats">
                <div><dt>Desain siap pesan</dt><dd className="num">{num(total)}+</dd></div>
                {minMoq > 0 && <div><dt>Minimum order</dt><dd className="num">{num(minMoq)} pcs</dd></div>}
                <div><dt>Jangkauan kirim</dt><dd>Seluruh Indonesia</dd></div>
              </dl>
            </div>
            <div className="about2-text">
              <p className="seclabel">Tentang kami</p>
              <h2 id="about-title">Goodie bag rapi &amp; konsisten untuk setiap brand.</h2>
              <p className="about2-lead">{settings.about}</p>
              <ul className="about2-points">
                <li><span className="about2-ic"><PackageCheck size={20} aria-hidden="true" /></span><span><b>Ready stock</b>Supply rutin untuk reseller, event, dan retail.</span></li>
                <li><span className="about2-ic"><PenLine size={20} aria-hidden="true" /></span><span><b>Custom branding</b>Logo, motif, dan ukuran sesuai kebutuhan brand.</span></li>
                <li><span className="about2-ic"><MapPin size={20} aria-hidden="true" /></span><span><b>Gudang sendiri</b>Dikirim dari {settings.address}.</span></li>
              </ul>
              <div className="about2-cta">
                <a className="btn btn-primary" href="/tentang-kami">Kenali kami <ArrowRight size={18} aria-hidden="true" /></a>
                {waText && <a className="btn btn-outline" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> <span className="num">{waText}</span></a>}
              </div>
            </div>
          </div>
        </section>

        {sections.faq.enabled && <FaqSectionView s={sections.faq} settings={settings} />}

        {/* ---------- Kontak ---------- */}
        <section id="kontak" className="kontak-band" aria-labelledby="kontak-title">
          <div className="container kontak-grid">
            <div className="kontak-text">
              <p className="seclabel">Kontak</p>
              <h2 id="kontak-title">Siap jadi partner supply kamu.</h2>
              <p className="kontak-lead">Untuk harga reseller, custom design, atau quantity besar, hubungi tim kami.</p>
              <ul className="kontak-facts">
                {minMoq > 0 && <li>Minimum order mulai {num(minMoq)} pcs per desain</li>}
                <li>Kirim ke seluruh Indonesia</li>
                <li>Bisa custom logo, motif, dan ukuran</li>
              </ul>
              <a className="btn btn-sun btn-lg" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Chat WhatsApp</a>
            </div>
            <div className="card kontak-card">
              <div className="kontak-map"><iframe title={`Peta lokasi ${settings.company_name}`} src={mapEmbedSrc(settings)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div>
              <div className="kontak-where">
                <address><MapPin size={18} aria-hidden="true" /><span>{settings.address}</span></address>
                {mapsUrl && <a className="linkbtn" href={mapsUrl} target="_blank" rel="noopener noreferrer">Buka Google Maps <ArrowRight size={16} aria-hidden="true" /></a>}
              </div>
            </div>
          </div>
        </section>
      </main>

      <PromoPopup promo={settings.promo_popup} />
    </StoreShell>
  );
}
