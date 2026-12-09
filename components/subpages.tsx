import { ArrowRight, ChevronRight, MapPin, MessageCircle, PackageCheck, PenLine } from 'lucide-react';
import type { Product, SiteSettings } from '@/lib/types';
import { waLink } from '@/lib/wa';
import { safeUrl } from '@/lib/safe';
import { mapEmbedSrc } from '@/lib/maps';
import { siteUrl, BRAND } from '@/lib/site';
import { jsonLdScript } from '@/lib/seo';
import { LogoMark, StoreShell, catalogMoq, formatWa } from '@/components/site-chrome';

const num = (n: number) => n.toLocaleString('id-ID');

/**
 * Bagian-bagian yang dipakai bersama oleh beranda dan halaman menu (/custom, /tentang-kami, /faq, /kontak).
 * Gayanya: app/home.css (bagian "HALAMAN MENU").
 */

/** Kerangka halaman menu: header + breadcrumb JSON-LD + <main className="home subpage">. */
export function SubPage({ settings, products, checkout, path, title, jsonLd, children }: {
  settings: SiteSettings; products: Product[]; checkout: boolean; path: string; title: string;
  jsonLd?: Record<string, unknown>[]; children: React.ReactNode;
}) {
  const crumbs = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Beranda', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: title, item: `${siteUrl}${path}` },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript({ '@context': 'https://schema.org', '@graph': [crumbs, ...(jsonLd ?? [])] })} />
      <StoreShell settings={settings} checkout={checkout} active={path} moq={catalogMoq(products)}>
        <main id="konten" className="home subpage">{children}</main>
      </StoreShell>
    </>
  );
}

/** Kepala halaman menu: panel gelap senada dengan hero beranda. */
export function PageHero({ crumb, kicker, title, lead, children, aside }: {
  crumb: string; kicker: string; title: React.ReactNode; lead?: React.ReactNode; children?: React.ReactNode; aside?: React.ReactNode;
}) {
  return (
    <section className="container ph" aria-labelledby="ph-title">
      <div className={aside ? 'ph-panel ph-panel--aside' : 'ph-panel'}>
        <div className="ph-copy">
          <nav className="ph-crumbs" aria-label="Breadcrumb"><a href="/">Beranda</a><ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{crumb}</span></nav>
          <p className="ph-kicker">{kicker}</p>
          <h1 id="ph-title" className="ph-title">{title}</h1>
          {lead && <p className="ph-lead">{lead}</p>}
          {children && <div className="ph-cta">{children}</div>}
        </div>
        {aside && <div className="ph-aside">{aside}</div>}
      </div>
    </section>
  );
}

/** Ajakan penutup di bawah halaman menu. */
export function CtaBand({ settings, title, text }: { settings: SiteSettings; title: string; text: string }) {
  return (
    <section className="container ctaband" aria-label="Hubungi kami">
      <div className="ctaband-box">
        <div><h2>{title}</h2><p>{text}</p></div>
        <div className="ctaband-actions">
          <a className="btn btn-sun btn-lg" href={waLink(settings)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Chat WhatsApp</a>
          <a className="btn btn-lg ctaband-ghost" href="/produk">Lihat katalog <ArrowRight size={18} aria-hidden="true" /></a>
        </div>
      </div>
    </section>
  );
}

/** Tentang: kartu logo perusahaan + teks + keunggulan. `more` = tampilkan tombol ke /tentang-kami (dipakai beranda). */
export function AboutSection({ settings, total, minMoq, more = true }: { settings: SiteSettings; total: number; minMoq: number; more?: boolean }) {
  const wa = waLink(settings);
  const waText = formatWa(settings.whatsapp_number);
  return (
    <section id="about" className="about2" aria-labelledby="about-title" data-reveal>
      <div className="container about2-grid">
        <div className="about2-brand">
          <div className="about2-logo"><LogoMark size={88} /></div>
          <p className="about2-name">{BRAND}</p>
          <p className="about2-legal">{settings.company_name}</p>
          {settings.tagline && <p className="about2-tag">{settings.tagline}</p>}
          <dl className="about2-stats">
            <div><dt>Desain siap pesan</dt><dd className="num">{num(total)}+</dd></div>
            {minMoq > 0 && <div><dt>Minimum order</dt><dd className="num">{num(minMoq)} pcs</dd></div>}
            <div><dt>Jangkauan kirim</dt><dd>Seluruh Indonesia</dd></div>
          </dl>
        </div>
        <div className="about2-text">
          <p className="seclabel">Tentang kami</p>
          <h2 id="about-title">Tas kami keluar dari gudang sendiri di Tangerang.</h2>
          <p className="about2-lead">{settings.about}</p>
          <ul className="about2-points">
            <li><span className="about2-ic"><PackageCheck size={20} aria-hidden="true" /></span><span><b>Ready stock</b>Harga dan sisa stok tertulis di setiap produk.</span></li>
            <li><span className="about2-ic"><PenLine size={20} aria-hidden="true" /></span><span><b>Sablon dan custom</b>Logo kamu dicetak di tas, ukuran dan motif bisa diatur.</span></li>
            <li><span className="about2-ic"><MapPin size={20} aria-hidden="true" /></span><span><b>Dikirim dari gudang</b>{settings.address}, Tangerang.</span></li>
          </ul>
          <div className="about2-cta">
            {more && <a className="btn btn-primary" href="/tentang-kami">Cerita kami <ArrowRight size={18} aria-hidden="true" /></a>}
            {waText && <a className={more ? 'btn btn-outline' : 'btn btn-primary'} href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> <span className="num">{waText}</span></a>}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Band kontak: ajakan + peta lokasi. */
export function ContactSection({ settings, minMoq, headingLevel = 2 }: { settings: SiteSettings; minMoq: number; headingLevel?: 1 | 2 }) {
  const wa = waLink(settings);
  const mapsUrl = safeUrl(settings.google_maps_url);
  const H = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <section id="kontak" className="kontak-band" aria-labelledby="kontak-title" data-reveal>
      <div className="container kontak-grid">
        <div className="kontak-text">
          <p className="seclabel">Kontak</p>
          <H id="kontak-title">Mau tanya dulu? Chat saja.</H>
          <p className="kontak-lead">Kirim nama atau foto produknya, jumlah yang kamu butuh, dan kota tujuan. Kami bantu hitung harga sampai ongkirnya.</p>
          <ul className="kontak-facts">
            {minMoq > 0 && <li>Minimum order mulai {num(minMoq)} pcs per desain</li>}
            <li>Kirim ke seluruh Indonesia</li>
            <li>Logo, motif, dan ukuran bisa custom</li>
          </ul>
          <a className="btn btn-sun btn-lg" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Chat WhatsApp</a>
        </div>
        <div className="card kontak-card">
          <div className="kontak-map"><iframe title={`Peta lokasi ${settings.company_name}`} src={mapEmbedSrc(settings)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div>
          <div className="kontak-where">
            <address><MapPin size={18} aria-hidden="true" /><span>{settings.address}</span></address>
            {mapsUrl && <a className="linkbtn" href={mapsUrl} target="_blank" rel="noopener noreferrer">Buka Google Maps <ArrowRight size={16} aria-hidden="true" /></a>}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Harga sablon dasar: per warna per sisi (dipakai di /custom, /faq, dan artikel blog). */
export const SABLON_PRICE = 2200;
export const SABLON_TEXT = `mulai Rp ${num(SABLON_PRICE)} per warna per sisi`;
export const SABLON_FAQ = {
  q: 'Berapa harga sablon logo di goodie bag?',
  a: `Sablon logo ${SABLON_TEXT}. Rumusnya: Rp ${num(SABLON_PRICE)} × jumlah warna × jumlah sisi. Contoh: logo 2 warna di satu sisi = Rp ${num(SABLON_PRICE * 2)} per tas, ditambah harga tasnya. Harga akhir dikonfirmasi tim sesuai area sablon, jenis tas, dan jumlah pesanan.`,
};

export const SABLON_EXAMPLES: [string, number, number][] = [
  ['Logo 1 warna, 1 sisi', 1, 1],
  ['Logo 2 warna, 1 sisi', 2, 1],
  ['Logo 1 warna, 2 sisi', 1, 2],
  ['Logo 2 warna, 2 sisi', 2, 2],
];

/** Kartu harga sablon: harga dasar, rumus, dan contoh hitungan. */
export function SablonPriceSection({ settings }: { settings: SiteSettings }) {
  return (
    <section id="harga-sablon" className="container sec sprice" aria-labelledby="sprice-title">
      <div className="sprice-box">
        <div className="sprice-main">
          <p className="seclabel">Harga sablon</p>
          <h2 id="sprice-title">Sablon logo mulai <span className="sprice-big num">Rp {num(SABLON_PRICE)}</span> <span className="sprice-unit">/ warna / sisi</span></h2>
          <p className="sprice-formula">Rumusnya sederhana: <b>Rp {num(SABLON_PRICE)} × jumlah warna × jumlah sisi</b>, lalu ditambah harga tasnya.</p>
          <div className="sprice-cta">
            <a className="btn btn-primary" href={waLink(settings)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Hitungkan harga</a>
            <a className="btn btn-outline" href="/blog/harga-sablon-goodie-bag">Cara menghitung <ArrowRight size={18} aria-hidden="true" /></a>
          </div>
        </div>
        <ul className="sprice-list" aria-label="Contoh biaya sablon per tas">
          {SABLON_EXAMPLES.map(([label, w, s]) => (
            <li key={label}><span>{label}</span><b className="num">Rp {num(SABLON_PRICE * w * s)}</b></li>
          ))}
          <li className="sprice-note">Biaya sablon per tas. Harga akhir dikonfirmasi tim sesuai area sablon, jenis tas, dan jumlah pesanan.</li>
        </ul>
      </div>
    </section>
  );
}
