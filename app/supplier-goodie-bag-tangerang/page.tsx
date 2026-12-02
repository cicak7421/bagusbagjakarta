import type { Metadata } from 'next';
import { ArrowRight, Check, MessageCircle } from 'lucide-react';
import { getData } from '@/lib/data';
import { categories } from '@/lib/categories';
import { waLink } from '@/lib/wa';
import { siteUrl, BRAND, LOCAL } from '@/lib/site';
import { CtaBand, ContactSection, PageHero, SABLON_FAQ, SABLON_TEXT, SablonPriceSection, SubPage } from '@/components/subpages';
import { catalogMoq } from '@/components/site-chrome';

/**
 * Halaman lokal untuk pencarian "supplier goodie bag tangerang".
 * Judul, H1, teks, FAQ, dan schema sengaja menyebut Tangerang supaya Google punya halaman yang jelas untuk kata kunci itu.
 */
export const revalidate = 300;

const PATH = '/supplier-goodie-bag-tangerang';
const TITLE = 'Supplier Goodie Bag Tangerang, Custom & Ready Stock';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: { absolute: `${TITLE} | ${BRAND}` },
    description: 'Supplier goodie bag di Tangerang: tas spunbond, paperbag, dan coolerbag ready stock & custom sablon logo. Gudang di Tangerang, kirim ke Tangsel, Jakarta, dan seluruh Indonesia.',
    alternates: { canonical: PATH },
    openGraph: { title: TITLE, url: PATH },
  };
}

const num = (n: number) => n.toLocaleString('id-ID');

export default async function TangerangPage() {
  const { settings, products, checkoutEnabled } = await getData();
  const moq = catalogMoq(products) ?? 0;
  const count = (name: string) => products.filter(p => p.category === name).length;
  const wa = waLink(settings);

  const faq: [string, string][] = [
    ['Di mana lokasi gudang Bagus-Bagus di Tangerang?', `Gudang kami ada di ${settings.address}, ${LOCAL.city}, ${LOCAL.region}. Hubungi kami lewat WhatsApp dulu sebelum datang supaya barang bisa disiapkan.`],
    ['Apakah bisa kirim ke Tangerang Selatan, BSD, Karawaci, Cikupa, atau Jakarta?', 'Bisa. Kami melayani Kota Tangerang, Tangerang Selatan, Kabupaten Tangerang, Jakarta, dan seluruh Indonesia lewat kurir. Karena dikirim dari Tangerang, ongkir ke area sekitar biasanya lebih hemat.'],
    ['Berapa minimum order goodie bag?', moq > 0 ? `Minimum order mulai ${num(moq)} pcs per desain. Harga per pcs dan MOQ tertera di setiap halaman produk.` : 'Minimum order tertera di setiap halaman produk. Untuk jumlah besar, hubungi kami untuk harga khusus.'],
    ['Bisa custom sablon logo?', `Bisa. ${SABLON_FAQ.a}`],
    ['Jenis goodie bag apa saja yang tersedia?', 'Tas spunbond, paperbag, dan coolerbag dalam berbagai ukuran, warna, dan motif, untuk event, seminar, souvenir, hampers, retail, dan reseller.'],
  ];

  const jsonLd = [
    {
      '@type': 'Service',
      '@id': `${siteUrl}${PATH}#service`,
      name: 'Supplier goodie bag Tangerang',
      serviceType: 'Supplier goodie bag custom & ready stock',
      provider: { '@id': `${siteUrl}/#org` },
      areaServed: LOCAL.areas.map(name => ({ '@type': 'City', name })),
      url: `${siteUrl}${PATH}`,
    },
    { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];

  return (
    <SubPage settings={settings} products={products} checkout={checkoutEnabled} path={PATH} title="Supplier Goodie Bag Tangerang" jsonLd={jsonLd}>
      <PageHero
        crumb="Supplier goodie bag Tangerang"
        kicker={`${BRAND} · Gudang di ${LOCAL.city}`}
        title={<>Supplier goodie bag <span className="ph-hl">Tangerang.</span></>}
        lead={`Tas spunbond, paperbag, dan coolerbag ready stock dan custom logo, langsung dari gudang kami di ${LOCAL.city}. Melayani reseller, event, sekolah, kantor, dan UMKM di Tangerang, Tangsel, Jakarta, sampai seluruh Indonesia.`}
        aside={
          <ul className="ph-checks" aria-label="Keunggulan">
            <li><span><Check size={16} aria-hidden="true" /></span>Gudang sendiri di {LOCAL.city}</li>
            <li><span><Check size={16} aria-hidden="true" /></span>Ready stock {num(products.length)}+ desain</li>
            <li><span><Check size={16} aria-hidden="true" /></span>Sablon logo {SABLON_TEXT}</li>
            {moq > 0 && <li><span><Check size={16} aria-hidden="true" /></span>Minimum order mulai {num(moq)} pcs</li>}
          </ul>
        }
      >
        <a className="btn btn-lg ph-btn-main" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Minta harga</a>
        <a className="btn btn-lg ph-btn-ghost" href="/produk">Lihat katalog <ArrowRight size={18} aria-hidden="true" /></a>
      </PageHero>

      <section className="container sec" aria-labelledby="tng-why">
        <div className="sechead"><div><p className="seclabel">Kenapa pilih kami</p><h2 id="tng-why">Supplier goodie bag dengan gudang di Tangerang</h2></div></div>
        <div className="ccards">
          <div className="ccard"><b>Dekat, ongkir hemat</b><span>Barang dikirim dari {settings.address}, {LOCAL.city}. Untuk alamat di Tangerang, Tangsel, dan Jakarta Barat, pengiriman lebih cepat dan ongkir lebih ringan.</span></div>
          <div className="ccard"><b>Ready stock untuk deadline mepet</b><span>Stok goodie bag tersedia di gudang, cocok untuk event, seminar, wisuda, dan acara kantor yang waktunya singkat.</span></div>
          <div className="ccard"><b>Custom logo &amp; motif</b><span>Sablon logo perusahaan, sekolah, atau toko kamu. Konsultasi desain gratis lewat WhatsApp.</span></div>
        </div>
      </section>

      <section className="container sec" aria-labelledby="tng-produk">
        <div className="sechead"><div><p className="seclabel">Produk</p><h2 id="tng-produk">Goodie bag yang tersedia di Tangerang</h2></div></div>
        <div className="ccards">
          {Object.entries(categories).map(([slug, c]) => (
            <a className="ccard" key={slug} href={`/kategori/${slug}`}>
              <b>Goodie bag {c.name.toLowerCase()}</b>
              <span>{c.desc}</span>
              <span className="ccard-go num">Lihat {num(count(c.name))} desain <ArrowRight size={16} aria-hidden="true" /></span>
            </a>
          ))}
        </div>
      </section>

      <section className="container sec" aria-labelledby="tng-area">
        <div className="sechead"><div><p className="seclabel">Area layanan</p><h2 id="tng-area">Melayani seluruh Tangerang dan sekitarnya</h2></div></div>
        <p>Kami melayani pesanan goodie bag untuk Kota Tangerang (Karawaci, Cipondoh, Ciledug, Batuceper, Benda, Neglasari), Tangerang Selatan (BSD, Serpong, Bintaro, Pamulang, Ciputat), Kabupaten Tangerang (Cikupa, Curug, Balaraja, Tigaraksa, Pasar Kemis, Kosambi), serta Jakarta dan kota lain di seluruh Indonesia. Pesan lewat website atau WhatsApp, lalu barang dikirim kurir atau bisa diatur pengambilannya di gudang.</p>
      </section>

      <SablonPriceSection settings={settings} />

      <section id="faq" className="section faq" aria-labelledby="faq-title">
        <div className="container">
          <div className="faqgrid">
            <div className="faqhead">
              <p className="seclabel">Bantuan</p>
              <h2 id="faq-title">Tanya jawab supplier goodie bag Tangerang</h2>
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

      <ContactSection settings={settings} minMoq={moq} />
      <CtaBand settings={settings} title="Butuh goodie bag di Tangerang?" text="Kirim jumlah, jenis tas, dan logo kamu lewat WhatsApp. Tim kami hitungkan harga dan estimasi waktunya." />
    </SubPage>
  );
}
