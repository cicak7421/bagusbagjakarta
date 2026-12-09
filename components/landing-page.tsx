import type { Metadata } from 'next';
import { ArrowRight, Check, MessageCircle } from 'lucide-react';
import { getData } from '@/lib/data';
import { categories } from '@/lib/categories';
import { waLink } from '@/lib/wa';
import { money } from '@/lib/format';
import { siteUrl } from '@/lib/site';
import { toCard, type CardProduct } from '@/lib/catalog';
import { ALL_AREA_LINKS, landingByPath, type LandingPageData } from '@/lib/landing-pages';
import { ProductCard } from '@/components/product-card';
import { CtaBand, ContactSection, PageHero, SABLON_TEXT, SablonPriceSection, SubPage } from '@/components/subpages';
import { catalogMoq } from '@/components/site-chrome';

/**
 * Halaman landing SEO (area & topik) — isinya dari lib/landing-pages.ts, kerangkanya sama dengan
 * /supplier-goodie-bag-tangerang supaya tampilannya konsisten.
 */
const num = (n: number) => n.toLocaleString('id-ID');

type Tokens = { moq: string; sablon: string; alamat: string; mulai: string };
const fill = (s: string, t: Tokens) => s.replace(/\{(moq|sablon|alamat|mulai)\}/g, (_, k: keyof Tokens) => t[k]);

async function tokens(): Promise<Tokens> {
  const { settings, products } = await getData();
  const priced = products.map(toCard).filter(p => p.price > 0);
  const min = priced.length ? Math.min(...priced.map(p => p.price)) : 0;
  const moq = catalogMoq(products) ?? 0;
  return { moq: moq > 0 ? num(moq) : '—', sablon: SABLON_TEXT, alamat: /tangerang/i.test(settings.address) ? settings.address : `${settings.address}, Tangerang`, mulai: min > 0 ? money(min) : 'harga terjangkau' };
}

export async function landingMetadata(path: string): Promise<Metadata> {
  const page = landingByPath(path);
  if (!page) return {};
  const t = await tokens();
  const title = fill(page.title, t);
  const description = fill(page.description, t);
  return { title: { absolute: title }, description, alternates: { canonical: path }, openGraph: { title, description, url: path } };
}

/** Pilih produk nyata untuk ditampilkan (maks 8), utamakan yang masih ada stok. */
function pickProducts(all: CardProduct[], mode: LandingPageData['products']): CardProduct[] {
  const ok = all.filter(p => !p.soldOut && p.price > 0);
  if (mode === 'murah') return [...ok].sort((a, b) => a.price - b.price).slice(0, 8);
  if (mode !== 'all') return ok.filter(p => p.category === mode).slice(0, 8);
  // campuran: bergantian dari tiap kategori supaya semua jenis tas terlihat
  const groups = Object.values(categories).map(c => ok.filter(p => p.category === c.name));
  const out: CardProduct[] = [];
  for (let i = 0; out.length < 8 && groups.some(g => g[i]); i++) for (const g of groups) if (g[i] && out.length < 8) out.push(g[i]);
  return out;
}

export async function LandingPage({ path }: { path: string }) {
  const page = landingByPath(path);
  if (!page) throw new Error(`landing page ${path} tidak ada di lib/landing-pages.ts`);
  const { settings, products, checkoutEnabled } = await getData();
  const t = await tokens();
  const f = (s: string) => fill(s, t);
  const wa = waLink(settings);
  const cards = pickProducts(products.map(toCard), page.products);
  const count = (name: string) => products.filter(p => p.category === name).length;
  const faq = page.faq.map(([q, a]) => [f(q), f(a)] as const);
  const url = `${siteUrl}${path}`;
  // Halaman area saling menautkan (halaman topik seperti /goodie-bag-murah tidak menampilkan blok ini)
  const areas = ALL_AREA_LINKS.some(a => a.href === path) ? ALL_AREA_LINKS.filter(a => a.href !== path) : [];

  const jsonLd = [
    {
      '@type': 'Service',
      '@id': `${url}#service`,
      name: page.service.name,
      serviceType: page.service.type,
      provider: { '@id': `${siteUrl}/#org` },
      ...(page.service.areaServed ? { areaServed: page.service.areaServed.map(name => ({ '@type': 'Place', name })) } : { areaServed: { '@type': 'Country', name: 'Indonesia' } }),
      url,
    },
    { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];

  return (
    <SubPage settings={settings} products={products} checkout={checkoutEnabled} path={path} title={page.crumb} jsonLd={jsonLd}>
      <PageHero
        crumb={page.crumb}
        kicker={page.kicker}
        title={<>{page.h1[0]} <span className="ph-hl">{page.h1[1]}</span></>}
        lead={f(page.lead)}
        aside={
          <ul className="ph-checks" aria-label="Keunggulan">
            {page.checks.map(c => <li key={c}><span><Check size={16} aria-hidden="true" /></span>{f(c)}</li>)}
          </ul>
        }
      >
        <a className="btn btn-lg ph-btn-main" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Minta harga</a>
        <a className="btn btn-lg ph-btn-ghost" href="/produk">Lihat katalog <ArrowRight size={18} aria-hidden="true" /></a>
      </PageHero>

      <div className="container sec lp-prose">
        {page.blocks.map((b, i) => (
          <section key={b.h2} aria-labelledby={`lp-b${i}`}>
            <h2 id={`lp-b${i}`}>{b.h2}</h2>
            {b.paras.map(p => <p key={p.slice(0, 40)}>{f(p)}</p>)}
            {b.list && <ul>{b.list.map(li => <li key={li.slice(0, 40)}>{f(li)}</li>)}</ul>}
          </section>
        ))}
      </div>

      {cards.length > 0 && (
        <section className="container sec" aria-labelledby="lp-produk">
          <div className="sechead"><div><p className="seclabel">Produk</p><h2 id="lp-produk">{page.productsTitle}</h2><p className="secsub">Harga per pcs dan stok sesuai katalog saat ini.</p></div></div>
          <div className="pgrid">{cards.map(p => <ProductCard key={p.id} p={p} />)}</div>
          <div className="ccards lp-cats">
            {Object.entries(categories).map(([slug, c]) => (
              <a className="ccard" key={slug} href={`/kategori/${slug}`}>
                <b>Goodie bag {c.name.toLowerCase()}</b>
                <span>{c.desc}</span>
                <span className="ccard-go num">Lihat {num(count(c.name))} desain <ArrowRight size={16} aria-hidden="true" /></span>
              </a>
            ))}
          </div>
        </section>
      )}

      <SablonPriceSection settings={settings} />

      <section id="faq" className="section faq" aria-labelledby="faq-title">
        <div className="container">
          <div className="faqgrid">
            <div className="faqhead">
              <p className="seclabel">Bantuan</p>
              <h2 id="faq-title">{page.faqTitle}</h2>
            </div>
            <div className="faqlist">
              {faq.map(([q, a], i) => (
                <details key={q} open={i === 0 ? true : undefined}>
                  <summary>{q}</summary>
                  <div className="faqans"><p>{a}</p></div>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      <nav className="container sec lp-related" aria-labelledby="lp-related">
        <h2 id="lp-related">Baca juga</h2>
        <ul>
          {page.related.map(r => <li key={r.href}><a href={r.href}>{r.label} <ArrowRight size={16} aria-hidden="true" /></a></li>)}
        </ul>
      </nav>

      {areas.length > 0 && (
        <nav className="container sec lp-related" aria-labelledby="lp-areas">
          <h2 id="lp-areas">Goodie bag di kota lain</h2>
          <ul>
            {areas.map(a => <li key={a.href}><a href={a.href}>Goodie bag {a.label} <ArrowRight size={16} aria-hidden="true" /></a></li>)}
            <li><a href="/area-layanan">Semua area layanan <ArrowRight size={16} aria-hidden="true" /></a></li>
          </ul>
        </nav>
      )}

      <ContactSection settings={settings} minMoq={catalogMoq(products) ?? 0} />
      <CtaBand settings={settings} title={page.cta.title} text={page.cta.text} />
    </SubPage>
  );
}

