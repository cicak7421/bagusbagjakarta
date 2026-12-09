import type { Metadata } from 'next';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { getData } from '@/lib/data';
import { waLink } from '@/lib/wa';
import { siteUrl, LOCAL } from '@/lib/site';
import { ALL_AREA_LINKS } from '@/lib/landing-pages';
import { CtaBand, ContactSection, PageHero, SubPage } from '@/components/subpages';
import { catalogMoq } from '@/components/site-chrome';

/**
 * Daftar semua halaman area. Footer hanya menautkan area Jabodetabek + halaman ini,
 * jadi halaman kota lain (lib/landing-pages-kota.ts) tetap punya jalur link dari setiap halaman.
 */
export const revalidate = 300;

const PATH = '/area-layanan';
const TITLE = 'Area Layanan Goodie Bag: Jabodetabek, Bandung, Surabaya & Kota Lain';
const DESCRIPTION = 'Kota yang kami layani: Tangerang, Jakarta, Bekasi, Depok, Bogor, Bandung, Karawang, Serang, Cilegon, Semarang, Jogja, Surabaya, Bali, Medan, dan Makassar. Goodie bag dikirim dari gudang di Tangerang ke seluruh Indonesia.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { title: TITLE, description: DESCRIPTION, url: PATH },
};

export default async function AreaPage() {
  const { settings, products, checkoutEnabled } = await getData();
  const wa = waLink(settings);
  const alamat = /tangerang/i.test(settings.address) ? settings.address : `${settings.address}, ${LOCAL.city}`;
  const jsonLd = [
    {
      '@type': 'ItemList',
      name: 'Area layanan goodie bag',
      itemListElement: ALL_AREA_LINKS.map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: `Goodie bag ${a.label}`, url: `${siteUrl}${a.href}` })),
    },
  ];
  return (
    <SubPage settings={settings} products={products} checkout={checkoutEnabled} path={PATH} title="Area layanan" jsonLd={jsonLd}>
      <PageHero
        crumb="Area layanan"
        kicker="Dikirim dari gudang di Tangerang"
        title={<>Area layanan <span className="ph-hl">goodie bag.</span></>}
        lead="Kami punya satu gudang di Tangerang dan mengirim tas spunbond, paper bag, dan cooler bag ke seluruh Indonesia lewat kurir. Pilih kotamu untuk melihat info yang paling sesuai."
      >
        <a className="btn btn-lg ph-btn-main" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Tanya ongkir</a>
        <a className="btn btn-lg ph-btn-ghost" href="/produk">Lihat katalog <ArrowRight size={18} aria-hidden="true" /></a>
      </PageHero>

      <nav className="container sec lp-related" aria-labelledby="area-list">
        <h2 id="area-list">Pilih kota</h2>
        <ul>
          {ALL_AREA_LINKS.map(a => <li key={a.href}><a href={a.href}>Goodie bag {a.label} <ArrowRight size={16} aria-hidden="true" /></a></li>)}
        </ul>
      </nav>

      <div className="container sec lp-prose">
        <section aria-labelledby="area-lain">
          <h2 id="area-lain">Kotamu tidak ada di daftar?</h2>
          <p>Tetap bisa pesan. Semua pesanan dikirim dari gudang kami di {alamat} ke alamat mana pun di Indonesia yang terjangkau kurir. Masukkan alamat tujuan di halaman checkout, ongkirnya langsung dihitung dari alamat dan berat paket sebelum kamu membayar.</p>
          <p>Untuk pesanan dalam jumlah besar atau yang dikejar tanggal acara, hubungi kami lewat WhatsApp lebih dulu supaya stok dan cara kirimnya bisa dipastikan.</p>
        </section>
      </div>

      <ContactSection settings={settings} minMoq={catalogMoq(products) ?? 0} />
      <CtaBand settings={settings} title="Mau kirim goodie bag ke kotamu?" text="Kirim jumlah, jenis tas, alamat tujuan, dan logo kamu lewat WhatsApp. Kami hitungkan harga dan ongkirnya." />
    </SubPage>
  );
}
