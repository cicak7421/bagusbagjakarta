import { siteUrl } from '@/lib/site';
import type { SiteSettings } from '@/lib/types';
import { safeUrl } from '@/lib/safe';
import { BRAND, LOCAL } from '@/lib/site';

/** Potong teks di batas kata (maks ~158 karakter) untuk meta description. */
export function clip(text: string, max = 158) {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 30)).replace(/[\s,.;:–—-]+$/, '')}…`;
}

/** JSON-LD aman disisipkan ke <script> (karakter "<" di-escape). */
export const jsonLdScript = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, '\\u003c') });

/**
 * Kebijakan pengembalian sesuai /kebijakan-pengembalian: komplain barang rusak/kurang/tidak sesuai
 * maks 3 × 24 jam setelah diterima; ongkir retur karena kesalahan toko ditanggung toko.
 * Retur karena berubah pikiran tidak diterima → returnFees ditanggung pembeli, retur barang cacat gratis.
 */
export const returnPolicyLd = () => ({
  '@type': 'MerchantReturnPolicy',
  applicableCountry: 'ID',
  returnPolicyCountry: 'ID',
  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
  merchantReturnDays: 3,
  returnMethod: 'https://schema.org/ReturnByMail',
  returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
  itemDefectReturnFees: 'https://schema.org/FreeReturn',
  itemCondition: 'https://schema.org/NewCondition',
  merchantReturnLink: `${siteUrl}/kebijakan-pengembalian`,
});

/** Identitas perusahaan untuk Google (dipakai di beranda & halaman tentang kami). */
export function organizationLd(s: SiteSettings) {
  const phone = s.whatsapp_number.replace(/\D/g, '');
  return {
    '@type': ['Organization', 'Store'],
    '@id': `${siteUrl}/#org`,
    name: BRAND,
    legalName: s.company_name,
    url: siteUrl,
    logo: `${siteUrl}/logo.png`,
    ...(safeUrl(s.hero_image_url) ? { image: safeUrl(s.hero_image_url) } : {}),
    description: s.about,
    ...(phone ? { telephone: `+${phone}` } : {}),
    address: { '@type': 'PostalAddress', streetAddress: s.address, addressLocality: LOCAL.city, addressRegion: LOCAL.region, postalCode: LOCAL.postalCode, addressCountry: 'ID' },
    geo: { '@type': 'GeoCoordinates', latitude: LOCAL.geo.latitude, longitude: LOCAL.geo.longitude },
    ...(safeUrl(s.google_maps_url) ? { hasMap: safeUrl(s.google_maps_url) } : {}),
    areaServed: [...LOCAL.areas.map(name => ({ '@type': 'City', name })), { '@type': 'Country', name: 'Indonesia' }],
    currenciesAccepted: 'IDR',
    hasMerchantReturnPolicy: returnPolicyLd(),
    contactPoint: { '@type': 'ContactPoint', contactType: 'sales', ...(phone ? { telephone: `+${phone}` } : {}), availableLanguage: ['id'], areaServed: 'ID' },
  };
}
