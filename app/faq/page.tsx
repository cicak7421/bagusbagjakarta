import type { Metadata } from 'next';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { getData } from '@/lib/data';
import { waLink } from '@/lib/wa';
import { fillTokens } from '@/lib/sections';
import { CtaBand, PageHero, SABLON_FAQ, SABLON_TEXT, SubPage } from '@/components/subpages';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'FAQ — Pertanyaan Seputar Goodie Bag',
  description: `Jawaban pertanyaan seputar goodie bag: harga sablon ${SABLON_TEXT}, minimum order, custom logo, pembayaran, dan pengiriman.`,
  alternates: { canonical: '/faq' },
  openGraph: { title: 'FAQ — Pertanyaan Seputar Goodie Bag', url: '/faq' },
};

export default async function FaqPage() {
  const { settings, products, sections, checkoutEnabled } = await getData();
  const dbItems = sections.faq.items.filter(f => f.q);
  // Harga sablon selalu tampil; dilewati kalau admin sudah menulis pertanyaan serupa.
  const items = dbItems.some(f => /sablon/i.test(f.q) && /harga|biaya/i.test(f.q)) ? dbItems : [SABLON_FAQ, ...dbItems];
  const ld = items.filter(f => f.a).map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: fillTokens(f.a, settings) } }));
  return (
    <SubPage settings={settings} products={products} checkout={checkoutEnabled} path="/faq" title="FAQ"
      jsonLd={ld.length ? [{ '@type': 'FAQPage', mainEntity: ld }] : []}>
      <PageHero
        crumb="FAQ"
        kicker="Bantuan"
        title={<>Ada pertanyaan? <span className="ph-hl">Kami jawab.</span></>}
        lead={sections.faq.subtitle || 'Hal-hal yang paling sering ditanyakan soal pemesanan, custom, pembayaran, dan pengiriman.'}
      />

      <section className="container sec faqpage" aria-label="Daftar pertanyaan">
        <div className="faqpage-grid">
          <div className="faqlist faqpage-list">
            {items.length ? items.map((f, i) => (
              <details key={i} open={i === 0 ? true : undefined}>
                <summary><span className="faqpage-n num">{String(i + 1).padStart(2, '0')}</span>{f.q}</summary>
                {f.a && <div className="faqans"><p>{fillTokens(f.a, settings)}</p></div>}
              </details>
            )) : <p>Belum ada pertanyaan. Silakan tanya langsung lewat WhatsApp.</p>}
          </div>
          <aside className="faqpage-side" aria-label="Butuh bantuan lain">
            <div className="faqpage-card">
              <b>Belum ketemu jawabannya?</b>
              <p>Tanya langsung ke tim kami, biasanya dibalas di jam kerja.</p>
              <a className="btn btn-wa-outline" href={waLink(settings)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Chat WhatsApp</a>
            </div>
            <nav className="faqpage-links" aria-label="Halaman terkait">
              <a href="/custom#harga-sablon">Harga sablon <ArrowRight size={16} aria-hidden="true" /></a>
              <a href="/custom">Cara custom logo <ArrowRight size={16} aria-hidden="true" /></a>
              <a href="/produk">Katalog &amp; harga <ArrowRight size={16} aria-hidden="true" /></a>
              <a href="/kebijakan-pengembalian">Pengembalian &amp; refund <ArrowRight size={16} aria-hidden="true" /></a>
              <a href="/kontak">Kontak &amp; lokasi <ArrowRight size={16} aria-hidden="true" /></a>
            </nav>
          </aside>
        </div>
      </section>

      <CtaBand settings={settings} title="Siap pesan?" text="Pilih produk di katalog atau minta penawaran untuk jumlah besar." />
    </SubPage>
  );
}
