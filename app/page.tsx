import Storefront from '@/components/storefront';
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/site';
import { getData, getPopularity } from '@/lib/data';
import { safeUrl } from '@/lib/safe';
import { fillTokens } from '@/lib/sections';
import { clip, jsonLdScript, organizationLd } from '@/lib/seo';
import { BRAND } from '@/lib/site';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getData();
  return {
    description: clip(`Supplier goodie bag custom & ready stock: tas spunbond, paper bag, dan cooler bag dengan sablon logo. Gudang di Tangerang, kirim ke Jabodetabek dan seluruh Indonesia. ${settings.hero_subtitle}`),
    alternates: { canonical: '/' },
    // Gambar share diambil dari app/opengraph-image.tsx (gambar bermerek), bukan foto produk
    openGraph: { type: 'website', locale: 'id_ID', siteName: BRAND, url: '/', title: `Supplier Goodie Bag Custom & Ready Stock | ${BRAND}`, description: 'Goodie bag spunbond, paperbag & coolerbag dari gudang di Tangerang. Bisa sablon logo, ready stock, kirim ke seluruh Indonesia.' },
  };
}

export default async function Home() {
  const { settings, products, sections, checkoutEnabled } = await getData();
  // FAQ untuk Google mengikuti isi FAQ yang diedit di admin
  const faq = sections.faq.enabled ? sections.faq.items.filter(f => f.a).map(f => [f.q, fillTokens(f.a, settings)] as const) : [];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      organizationLd(settings),
      { '@type': 'WebSite', '@id': `${siteUrl}/#site`, url: siteUrl, name: BRAND, alternateName: settings.company_name, inLanguage: 'id-ID', publisher: { '@id': `${siteUrl}/#org` } },
      {
        '@type': 'ItemList', name: 'Katalog goodie bag',
        itemListElement: products.map((p, i) => ({
          '@type': 'ListItem', position: i + 1, url: `${siteUrl}/produk/${p.slug}`, name: p.name,
          ...(safeUrl(p.image_url) ? { image: safeUrl(p.image_url) } : {}),
        })),
      },
      ...(faq.length ? [{ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] : []),
    ],
  };
  return (<>
    <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(jsonLd)} />
    <Storefront settings={settings} products={products} sections={sections} checkout={checkoutEnabled} popularity={await getPopularity()} />
  </>);
}
