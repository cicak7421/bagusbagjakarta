import type { Metadata } from 'next';
import { ArrowRight, Check, MessageCircle } from 'lucide-react';
import { getData } from '@/lib/data';
import { waLink } from '@/lib/wa';
import { clip } from '@/lib/seo';
import { CustomSectionView, FaqSectionView, HowtoSection } from '@/components/page-sections';
import { CtaBand, PageHero, SABLON_TEXT, SablonPriceSection, SubPage } from '@/components/subpages';
import { catalogMoq } from '@/components/site-chrome';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { sections } = await getData();
  return {
    title: 'Custom Goodie Bag dengan Logo & Motif',
    description: clip(`Custom goodie bag spunbond, paperbag, dan coolerbag dengan logo brand kamu. Sablon ${SABLON_TEXT}. ${sections.custom.text}`),
    alternates: { canonical: '/custom' },
    openGraph: { title: 'Custom Goodie Bag dengan Logo & Motif', url: '/custom' },
  };
}

export default async function CustomPage() {
  const { settings, products, sections, checkoutEnabled } = await getData();
  const moq = catalogMoq(products) ?? 0;
  const checks = sections.custom.checks.length ? sections.custom.checks : ['Sablon / print logo', 'Motif & warna sesuai brand', 'Ukuran bisa disesuaikan'];
  return (
    <SubPage settings={settings} products={products} checkout={checkoutEnabled} path="/custom" title="Custom">
      <PageHero
        crumb="Custom"
        kicker="Custom branding"
        title={<>Goodie bag dengan <span className="ph-hl">logo brand kamu.</span></>}
        lead="Kirim logo atau ide desainnya, kami bantu pilih bahan, ukuran, dan teknik cetak yang pas, dari konsultasi sampai barang sampai."
        aside={
          <ul className="ph-checks" aria-label="Yang bisa dicustom">
            <li><span><Check size={16} aria-hidden="true" /></span>Sablon {SABLON_TEXT}</li>
            {checks.slice(0, 3).map(t => <li key={t}><span><Check size={16} aria-hidden="true" /></span>{t}</li>)}
            {moq > 0 && <li><span><Check size={16} aria-hidden="true" /></span>Mulai {moq.toLocaleString('id-ID')} pcs per desain</li>}
          </ul>
        }
      >
        <a className="btn btn-lg ph-btn-main" href={waLink(settings)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Konsultasi custom</a>
        <a className="btn btn-lg ph-btn-ghost" href="/produk">Lihat contoh produk <ArrowRight size={18} aria-hidden="true" /></a>
      </PageHero>

      <SablonPriceSection settings={settings} />
      <CustomSectionView s={sections.custom} settings={settings} />
      {sections.howto.enabled && <HowtoSection s={sections.howto} />}
      {sections.faq.enabled && <FaqSectionView s={sections.faq} settings={settings} />}

      <CtaBand settings={settings} title="Punya desain sendiri?" text="Kirim logo atau referensinya lewat WhatsApp, tim kami hitungkan harga dan estimasi waktunya." />
    </SubPage>
  );
}
