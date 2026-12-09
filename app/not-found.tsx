import type { Metadata } from 'next';
import { ArrowRight, MessageCircle, Search } from 'lucide-react';
import { getData } from '@/lib/data';
import { categories } from '@/lib/categories';
import { MIN_REAL_PRICE, toCard } from '@/lib/catalog';
import { waLink } from '@/lib/wa';
import { money } from '@/lib/format';
import { StoreShell, catalogMoq } from '@/components/site-chrome';
import { ProductCard } from '@/components/product-card';

export const metadata: Metadata = { title: 'Halaman tidak ditemukan', robots: { index: false } };

/**
 * 404: short message, a search box, category shortcuts and four in-stock products,
 * so a broken link still lands somewhere useful. Quiet one-line footer.
 */
export default async function NotFound() {
  const { settings, products, checkoutEnabled } = await getData();
  const cards = products.map(toCard);
  const picks = cards.filter(c => c.price >= MIN_REAL_PRICE && !c.soldOut && c.image).sort((a, b) => b.stock - a.stock).slice(0, 4);
  const cats = Object.entries(categories).map(([slug, c]) => {
    const list = cards.filter(p => p.category === c.name);
    const priced = list.filter(p => p.price >= MIN_REAL_PRICE).map(p => p.price);
    return { slug, name: c.name, count: list.length, from: priced.length ? Math.min(...priced) : 0 };
  }).filter(c => c.count);

  return (
    <StoreShell settings={settings} checkout={checkoutEnabled} moq={catalogMoq(products)} search={false} footer="min" cta={false}>
      <main id="konten" className="nf">
        <section className="container nf-hero" aria-labelledby="nf-title">
          <div className="nf-art" aria-hidden="true">
            <span className="nf-num">4</span>
            <svg className="nf-bag" viewBox="0 0 120 130" width="120" height="130" fill="none" focusable="false">
              <path d="M40 48V36a20 20 0 0 1 40 0v12" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
              <path d="M22 46h76a6 6 0 0 1 6 5.4l5.5 60A10 10 0 0 1 99.5 122h-79a10 10 0 0 1-10-10.6l5.5-60A6 6 0 0 1 22 46Z" fill="var(--surface)" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
              <circle cx="46" cy="80" r="5" fill="currentColor" /><circle cx="74" cy="80" r="5" fill="currentColor" />
              <path d="M48 100c7-6 17-6 24 0" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            </svg>
            <span className="nf-num">4</span>
          </div>
          <p className="bb-eyebrow">Halaman tidak ditemukan</p>
          <h1 id="nf-title">Tasnya nggak ketemu di rak ini.</h1>
          <p className="nf-lead">Mungkin linknya salah ketik, atau produknya sudah tidak dijual. Coba cari di sini:</p>
          <form className="nf-search" action="/produk" method="get" role="search">
            <Search size={20} aria-hidden="true" />
            <input type="search" name="q" placeholder="Cari produk, motif, atau SKU" aria-label="Cari produk" maxLength={60} enterKeyHint="search" />
            <button type="submit" className="btn btn-primary">Cari</button>
          </form>
          <div className="nf-actions">
            <a className="btn btn-outline" href="/produk">Lihat semua produk <ArrowRight size={18} aria-hidden="true" /></a>
            {cats.map(c => (
              <a key={c.slug} className="nf-cat" href={`/kategori/${c.slug}`}>
                <b>{c.name}</b><span className="num">{c.count} desain{c.from > 0 && <> · mulai {money(c.from)}</>}</span>
              </a>
            ))}
          </div>
        </section>

        {picks.length > 0 && (
          <section className="container nf-picks" aria-labelledby="nf-picks-title">
            <h2 id="nf-picks-title">Atau lihat yang ini dulu</h2>
            <div className="pgrid nf-grid">{picks.map(p => <ProductCard key={p.id} p={p} />)}</div>
          </section>
        )}

        <p className="container nf-help">
          Masih belum ketemu? <a href={waLink(settings)} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true" /> Tanya admin di WhatsApp</a>
        </p>
      </main>
    </StoreShell>
  );
}
