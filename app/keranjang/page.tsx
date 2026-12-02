import type { Metadata } from 'next';
import { MessageCircle } from 'lucide-react';
import { getData } from '@/lib/data';
import { EmptyArt, StoreShell, catalogMoq } from '@/components/site-chrome';
import { getShipSettings, liveShippingReady } from '@/lib/shipping-server';
import { pickupOption } from '@/lib/shipping';
import CartView from '@/components/cart-view';
import { onlinePayReady } from '@/lib/payments';
import { waLink } from '@/lib/wa';

export const revalidate = 300;
export const metadata: Metadata = { title: 'Keranjang', robots: { index: false, follow: false } };

export default async function CartPage() {
  const { settings, products, checkoutEnabled } = await getData();
  const shipSettings = await getShipSettings();
  return (
    <StoreShell settings={settings} checkout={checkoutEnabled} bar={checkoutEnabled} moq={catalogMoq(products)}>
      <main id="konten" className="container container--form flowpage">
        {checkoutEnabled ? <CartView shipLive={liveShippingReady()} online={onlinePayReady()} pickup={shipSettings.pickup.enabled ? pickupOption(shipSettings) : null} art={<EmptyArt />} /> : (
          <>
            <header className="shophead"><div><h1>Keranjang</h1></div></header>
            <div className="emptystate">
              <EmptyArt />
              <h2>Checkout online belum aktif</h2>
              <p>Pesan langsung lewat WhatsApp, tim kami siap membantu.</p>
              <a className="btn btn-wa" href={waLink(settings)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Chat WhatsApp</a>
            </div>
          </>
        )}
      </main>
    </StoreShell>
  );
}
