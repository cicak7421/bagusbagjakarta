import './globals.css';
import './shop.css';
import './store.css';
// Urutan import menentukan siapa yang menang saat spesifisitas sama, jangan diacak:
// gaya lama (globals, shop, store) -> theme.css (token desain + dasar dan chrome toko di bawah .toko) -> CSS per halaman.
import './theme.css';
import './home.css';
import './catalog.css';
import './pdp.css';
import './account.css';
// Brand layer: homepage layout and final visual polish. Keep last so it wins over the older layers.
import './brand.css';
import { siteUrl } from '@/lib/site';
import AuthToast from '@/components/auth-toast';
import type { Metadata, Viewport } from 'next';
import { Fraunces, Plus_Jakarta_Sans } from 'next/font/google';

// Font variabel (tanpa daftar weight): toko memakai 400-700, panel admin tetap mendapat 800.
const body = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-body', display: 'swap', preload: true, adjustFontFallback: true });
// Display serif for storefront headings (h1/h2) only.
const display = Fraunces({ subsets: ['latin'], variable: '--font-display', display: 'swap', axes: ['SOFT', 'opsz'] });

const title = 'Supplier Goodie Bag Tangerang, Custom & Ready Stock | Bagus-Bagus';
const description = 'Supplier goodie bag di Tangerang: spunbond, paperbag, dan coolerbag untuk reseller, event, dan corporate. Ready stock, bisa custom logo, kirim ke seluruh Indonesia.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: '%s | Bagus-Bagus' },
  description,
  applicationName: 'Bagus-Bagus',
  keywords: ['goodie bag', 'goodie bag custom', 'tas spunbond', 'paperbag custom', 'coolerbag', 'supplier goodie bag', 'goodie bag reseller', 'goodie bag Jakarta', 'goodie bag Tangerang', 'grosir goodie bag'],
  category: 'shopping',
  formatDetection: { telephone: false, address: false, email: false },
  openGraph: { type: 'website', locale: 'id_ID', siteName: 'Bagus-Bagus', title, description },
  twitter: { card: 'summary_large_image', title, description },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
};
export const viewport: Viewport = { themeColor: '#FFFFFF', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="id" className={`${body.variable} ${display.variable}`}><body>{children}<AuthToast /></body></html>;
}
