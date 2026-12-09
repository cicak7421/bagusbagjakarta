import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ChevronRight, MessageCircle } from 'lucide-react';
import { getData } from '@/lib/data';
import { waLink } from '@/lib/wa';
import { siteUrl } from '@/lib/site';
import { money } from '@/lib/format';
import { categories, type CategorySlug } from '@/lib/categories';
import { EmptyArt, StoreShell, catalogMoq } from '@/components/site-chrome';
import Catalog from '@/components/catalog';
import { toCard } from '@/lib/catalog';
import { jsonLdScript } from '@/lib/seo';
import { SABLON_TEXT } from '@/components/subpages';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const revalidate = 60;
export const generateStaticParams = () => Object.keys(categories).map(slug => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = categories[slug as CategorySlug];
  if (!c) return {};
  return { title: { absolute: c.title }, description: c.desc, alternates: { canonical: `/kategori/${slug}` }, openGraph: { title: c.title, description: c.desc, url: `/kategori/${slug}` } };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const c = categories[slug as CategorySlug];
  if (!c) notFound();
  const { settings, products, checkoutEnabled } = await getData();
  const cards = products.filter(p => p.category === c.name).map(toCard);
  const priced = cards.filter(p => p.price > 0);
  const fromPrice = priced.length ? Math.min(...priced.map(p => p.price)) : 0;
  const minMoq = cards.length ? Math.min(...cards.map(p => p.moq)) : 0;
  const wa = waLink(settings);
  const url = `${siteUrl}/kategori/${slug}`;
  const fill = (s: string) => s
    .replace(/\{mulai\}/g, fromPrice > 0 ? money(fromPrice) : 'harga terjangkau')
    .replace(/\{moq\}/g, minMoq > 0 ? minMoq.toLocaleString('id-ID') : 'sesuai halaman produk')
    .replace(/\{sablon\}/g, SABLON_TEXT);
  const faq = c.faq.map(([q, a]) => [fill(q), fill(a)] as const);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Beranda', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Katalog', item: `${siteUrl}/produk` },
        { '@type': 'ListItem', position: 3, name: c.name, item: url } ] },
      { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@type': 'CollectionPage', name: c.h1, description: c.desc, url, mainEntity: { '@type': 'ItemList', numberOfItems: cards.length, itemListElement: cards.slice(0, 60).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${siteUrl}/produk/${p.slug}`, name: p.name })) } },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(jsonLd)} />
      <StoreShell settings={settings} checkout={checkoutEnabled} search={false} active={`/kategori/${slug}`} moq={catalogMoq(products)}>
        <main id="konten" className="container catpage">
          <nav className="crumbs" aria-label="Breadcrumb"><a href="/">Beranda</a><ChevronRight size={14} aria-hidden="true" /><a href="/produk">Katalog</a><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{c.name}</span></nav>
          <header className="pagehead">
            <h1>{c.h1}</h1>
            {/* dipotong dua baris di HP: uraian lengkapnya ada di blok "Tentang ... dari kami" di bawah */}
            <p className="pagehead-desc pagehead-desc--clamp">{c.desc}</p>
            {cards.length > 0 && (
              <p className="pagefacts">
                <span>{cards.length.toLocaleString('id-ID')} desain</span>
                {fromPrice > 0 && <span>mulai {money(fromPrice)} /pcs</span>}
                {minMoq > 0 && <span>min. {minMoq.toLocaleString('id-ID')} pcs</span>}
              </p>
            )}
          </header>
          <nav className="tabs" aria-label="Kategori produk">
            <a href="/produk">Semua <small>{products.length.toLocaleString('id-ID')}</small></a>
            {Object.entries(categories).map(([s, x]) => (
              <a key={s} href={`/kategori/${s}`} aria-current={s === slug ? 'page' : undefined}>{x.name} <small>{products.filter(p => p.category === x.name).length.toLocaleString('id-ID')}</small></a>
            ))}
          </nav>
          {cards.length
            ? <Catalog products={cards} lockCategory={c.name} waHref={wa} />
            : (
              <div className="emptystate">
                <EmptyArt />
                <h2>Produk {c.name} belum tersedia</h2>
                <p>Kategori ini belum punya produk di katalog. Hubungi kami untuk permintaan khusus.</p>
                <div className="btnrow">
                  <a className="btn btn-outline" href="/produk">Lihat semua produk</a>
                  <a className="btn btn-wa-outline" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Tanya via WhatsApp</a>
                </div>
              </div>
            )}
          <section className="catabout" aria-labelledby="catabout-title">
            <div className="catabout-text">
              <h2 id="catabout-title">Tentang {c.name.toLowerCase()} dari kami</h2>
              {c.sections.map(s => (
                <div key={s.h3}>
                  <h3>{s.h3}</h3>
                  {s.paras.map(p => <p key={p.slice(0, 40)}>{fill(p)}</p>)}
                </div>
              ))}
            </div>
            <aside className="panel-soft catabout-cta" aria-labelledby="catabout-cta-title">
              <h3 id="catabout-cta-title">Butuh custom?</h3>
              <p>Ukuran, motif, dan logo bisa disesuaikan dengan brand kamu.</p>
              <a className="btn btn-wa-outline" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Konsultasi custom via WhatsApp</a>
            </aside>
          </section>
          {cards.length > 0 && (
            // Daftar link biasa ke SEMUA produk kategori ini. Katalog di atas hanya merender 24 produk
            // (sisanya muncul lewat tombol "Tampilkan lagi" yang tidak diklik Googlebot), jadi tanpa daftar
            // ini sebagian besar halaman produk tidak punya link internal yang bisa di-crawl.
            <section className="catindex" aria-labelledby="catindex-title">
              <h2 id="catindex-title">Semua desain {c.name.toLowerCase()} ({cards.length.toLocaleString('id-ID')})</h2>
              <ul>
                {cards.map(p => <li key={p.id}><a href={`/produk/${p.slug}`}>{p.name}</a></li>)}
              </ul>
            </section>
          )}
          <section className="catfaq" aria-labelledby="catfaq-title">
            <h2 id="catfaq-title">Tanya jawab {c.name.toLowerCase()}</h2>
            <div className="faqlist">
              {faq.map(([q, a], i) => (
                <details key={q} open={i === 0 ? true : undefined}>
                  <summary>{q}</summary>
                  <div className="faqans"><p>{a}</p></div>
                </details>
              ))}
            </div>
            <p className="catfaq-more">Lihat juga: <a href="/goodie-bag-murah">goodie bag murah</a> · <a href="/tas-seminar-kit">tas seminar kit</a> · <a href="/supplier-goodie-bag-tangerang">supplier goodie bag Tangerang</a> · <a href="/custom">custom logo</a></p>
          </section>
        </main>
      </StoreShell>
    </>
  );
}
