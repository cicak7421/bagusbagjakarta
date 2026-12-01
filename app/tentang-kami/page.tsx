import type { Metadata } from 'next';
import { ArrowRight, MessageCircle, PackageCheck, PenLine, Truck } from 'lucide-react';
import { getData } from '@/lib/data';
import { categories } from '@/lib/categories';
import { clip } from '@/lib/seo';
import { waLink } from '@/lib/wa';
import { BRAND } from '@/lib/site';
import { AboutSection, CtaBand, PageHero, SubPage } from '@/components/subpages';
import { catalogMoq } from '@/components/site-chrome';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getData();
  return {
    title: 'Tentang Kami',
    description: clip(`${settings.company_name}: supplier goodie bag spunbond, paperbag, dan coolerbag. ${settings.about}`),
    alternates: { canonical: '/tentang-kami' },
    openGraph: { title: `Tentang ${settings.company_name}`, url: '/tentang-kami' },
  };
}

export default async function AboutPage() {
  const { settings, products, checkoutEnabled } = await getData();
  const count = (name: string) => products.filter(p => p.category === name).length;
  return (
    <SubPage settings={settings} products={products} checkout={checkoutEnabled} path="/tentang-kami" title="Tentang Kami">
      <PageHero
        crumb="Tentang kami"
        kicker={`${BRAND} · ${settings.company_name}`}
        title={<>Supplier goodie bag untuk <span className="ph-hl">brand yang mau diingat.</span></>}
        lead={settings.tagline || 'Melayani reseller, event organizer, perusahaan, dan toko retail di seluruh Indonesia.'}
      >
        <a className="btn btn-lg ph-btn-main" href="/produk">Lihat katalog <ArrowRight size={18} aria-hidden="true" /></a>
        <a className="btn btn-lg ph-btn-ghost" href={waLink(settings)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Hubungi kami</a>
      </PageHero>

      <AboutSection settings={settings} total={products.length} minMoq={catalogMoq(products) ?? 0} more={false} />

      <section className="container sec" aria-labelledby="sedia-title">
        <div className="sechead"><div><p className="seclabel">Produk</p><h2 id="sedia-title">Apa yang kami sediakan</h2></div></div>
        <div className="ccards">
          {Object.entries(categories).map(([slug, c]) => (
            <a className="ccard" key={slug} href={`/kategori/${slug}`}>
              <b>Goodie bag {c.name.toLowerCase()}</b>
              <span>{c.desc}</span>
              <span className="ccard-go num">Lihat {count(c.name).toLocaleString('id-ID')} desain <ArrowRight size={16} aria-hidden="true" /></span>
            </a>
          ))}
        </div>
      </section>

      <section className="container sec" aria-labelledby="kerja-title">
        <div className="sechead"><div><p className="seclabel">Cara kerja</p><h2 id="kerja-title">Cara kami bekerja</h2></div></div>
        <div className="ccards">
          <div className="ccard"><span className="ccard-ic"><PackageCheck size={22} aria-hidden="true" /></span><b>Ready stock</b><span>Stok, harga per pcs, dan minimum order tampil langsung di katalog, jadi kebutuhan bisa dihitung sebelum memesan.</span></div>
          <div className="ccard"><span className="ccard-ic"><PenLine size={22} aria-hidden="true" /></span><b>Custom</b><span>Ukuran, motif, dan logo bisa disesuaikan. Tim kami mendampingi dari konsultasi sampai pengiriman.</span></div>
          <div className="ccard"><span className="ccard-ic"><Truck size={22} aria-hidden="true" /></span><b>Pengiriman</b><span>Dikirim dari gudang kami ({settings.address}) ke seluruh Indonesia.</span></div>
        </div>
      </section>

      <CtaBand settings={settings} title="Mau kerja sama?" text="Untuk harga reseller, event, atau corporate order, hubungi tim kami." />
    </SubPage>
  );
}
