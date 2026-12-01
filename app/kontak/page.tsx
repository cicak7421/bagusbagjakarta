import type { Metadata } from 'next';
import { ArrowRight, MapPin, MessageCircle, Truck } from 'lucide-react';
import { getData } from '@/lib/data';
import { waLink } from '@/lib/wa';
import { safeUrl } from '@/lib/safe';
import { clip } from '@/lib/seo';
import { ContactSection, PageHero, SubPage } from '@/components/subpages';
import { catalogMoq, formatWa } from '@/components/site-chrome';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getData();
  return {
    title: 'Kontak & Lokasi',
    description: clip(`Hubungi ${settings.company_name} lewat WhatsApp untuk harga reseller, custom, dan order jumlah besar. Alamat: ${settings.address}.`),
    alternates: { canonical: '/kontak' },
    openGraph: { title: 'Kontak & Lokasi', url: '/kontak' },
  };
}

export default async function KontakPage() {
  const { settings, products, checkoutEnabled } = await getData();
  const wa = waLink(settings);
  const waText = formatWa(settings.whatsapp_number);
  const mapsUrl = safeUrl(settings.google_maps_url);
  return (
    <SubPage settings={settings} products={products} checkout={checkoutEnabled} path="/kontak" title="Kontak">
      <PageHero
        crumb="Kontak"
        kicker="Kontak"
        title={<>Ngobrol dulu, <span className="ph-hl">gratis.</span></>}
        lead="Tanya harga reseller, minta penawaran custom, atau cek stok untuk jumlah besar. Tim kami bantu sampai pesanan dikirim."
      />

      <section className="container sec" aria-label="Cara menghubungi kami">
        <div className="ccards">
          <a className="ccard ccard--wa" href={wa} target="_blank" rel="noopener noreferrer">
            <span className="ccard-ic"><MessageCircle size={22} aria-hidden="true" /></span>
            <b>WhatsApp</b>
            <span className="num">{waText || 'Chat sekarang'}</span>
            <span className="ccard-go">Mulai chat <ArrowRight size={16} aria-hidden="true" /></span>
          </a>
          <a className="ccard" href={mapsUrl || '#kontak'} {...(mapsUrl ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
            <span className="ccard-ic"><MapPin size={22} aria-hidden="true" /></span>
            <b>Gudang &amp; kantor</b>
            <span>{settings.address}</span>
            <span className="ccard-go">{mapsUrl ? 'Buka Google Maps' : 'Lihat peta'} <ArrowRight size={16} aria-hidden="true" /></span>
          </a>
          <a className="ccard" href="/produk">
            <span className="ccard-ic"><Truck size={22} aria-hidden="true" /></span>
            <b>Pengiriman</b>
            <span>Dikirim ke seluruh Indonesia, ongkir dikonfirmasi sesuai alamat.</span>
            <span className="ccard-go">Lihat katalog <ArrowRight size={16} aria-hidden="true" /></span>
          </a>
        </div>
      </section>

      <ContactSection settings={settings} minMoq={catalogMoq(products) ?? 0} />
    </SubPage>
  );
}
