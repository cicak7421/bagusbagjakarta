import { ImageResponse } from 'next/og';
import { getData } from '@/lib/data';
import { toCard } from '@/lib/catalog';
import { normalizeTiers } from '@/lib/discounts';
import { BRAND } from '@/lib/site';

export const revalidate = 3600;
export const alt = `${BRAND} — Supplier goodie bag custom & ready stock`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const rp = (n: number) => 'Rp ' + n.toLocaleString('id-ID');

/** Gambar preview saat link website dibagikan (WhatsApp, Facebook, X, Telegram). */
export default async function OgImage() {
  let count = 0, from = 0, deal = 0;
  try {
    const { products, settings } = await getData();
    const priced = products.map(toCard).filter(c => c.price > 0);
    count = products.length;
    from = priced.length ? Math.min(...priced.map(c => c.price)) : 0;
    deal = normalizeTiers(settings.qty_discounts).reduce((m, t) => Math.max(m, t.percent), 0);
  } catch { /* tetap tampil tanpa angka */ }

  const stats = [
    count > 0 && { k: `${count}+`, v: 'desain siap pesan' },
    from > 0 && { k: rp(from), v: 'harga mulai /pcs' },
    deal > 0 ? { k: `s.d. ${deal}%`, v: 'diskon grosir' } : { k: '34 provinsi', v: 'kirim seluruh Indonesia' },
  ].filter(Boolean) as { k: string; v: string }[];

  // Tumpukan "tas" dekoratif (tanpa foto agar ringan & selalu tajam)
  const bag = (w: number, h: number, bg: string, rot: number, x: number, y: number, label: string, ink: string) => (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h + 40, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `rotate(${rot}deg)` }}>
      <div style={{ width: w * 0.42, height: 56, border: `10px solid ${bg}`, borderBottom: 'none', borderRadius: '60px 60px 0 0', opacity: 0.95 }} />
      <div style={{ width: w, height: h, background: bg, borderRadius: 22, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 26, boxShadow: '0 30px 60px rgba(0,0,0,.45)' }}>
        <div style={{ fontSize: 26, fontWeight: 800, color: ink, letterSpacing: -0.5 }}>{label}</div>
      </div>
    </div>
  );

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', color: '#fff', fontFamily: 'sans-serif',
        background: 'linear-gradient(150deg,#0b0f19 0%,#111827 55%,#0f172a 100%)' }}>
        <div style={{ position: 'absolute', right: -160, top: -200, width: 720, height: 720, borderRadius: 720, background: 'radial-gradient(circle, rgba(59,130,246,.45), rgba(59,130,246,0) 65%)', display: 'flex' }} />
        <div style={{ position: 'absolute', left: -200, bottom: -260, width: 640, height: 640, borderRadius: 640, background: 'radial-gradient(circle, rgba(99,102,241,.30), rgba(99,102,241,0) 65%)', display: 'flex' }} />

        {/* kiri: teks */}
        <div style={{ display: 'flex', flexDirection: 'column', width: 690, padding: '64px 0 56px 72px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{ width: 64, height: 64, borderRadius: 16, background: '#fff', color: '#0b0f19', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 800, letterSpacing: -1 }}>BB</div>
            <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: -1 }}>{BRAND}</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 46, fontSize: 64, fontWeight: 800, lineHeight: 1.04, letterSpacing: -2.5 }}>
            <span>Goodie bag custom</span>
            <span style={{ color: '#93c5fd' }}>untuk brand kamu.</span>
          </div>
          <div style={{ marginTop: 22, fontSize: 26, color: 'rgba(255,255,255,.72)', lineHeight: 1.4, display: 'flex' }}>
            Spunbond, paperbag & coolerbag — bisa sablon logo, ready stock, untuk reseller, event & corporate.
          </div>
          <div style={{ display: 'flex', gap: 14, marginTop: 'auto' }}>
            {stats.map(s => (
              <div key={s.k} style={{ display: 'flex', flexDirection: 'column', padding: '14px 20px', borderRadius: 16, background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.16)' }}>
                <span style={{ fontSize: 28, fontWeight: 800, letterSpacing: -0.5 }}>{s.k}</span>
                <span style={{ fontSize: 18, color: 'rgba(255,255,255,.68)', marginTop: 2 }}>{s.v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* kanan: ilustrasi tas */}
        <div style={{ position: 'relative', display: 'flex', flex: 1 }}>
          {bag(220, 250, '#6366f1', -12, 0, 230, 'Paperbag', '#e0e7ff')}
          {bag(220, 250, '#22c55e', 11, 268, 245, 'Coolerbag', '#052e16')}
          {bag(250, 280, '#ffffff', -2, 125, 70, 'Spunbond', '#0b0f19')}
          <div style={{ position: 'absolute', right: 56, bottom: 44, fontSize: 24, fontWeight: 700, color: 'rgba(255,255,255,.85)', display: 'flex' }}>bagusbagus88.com</div>
        </div>
      </div>
    ),
    size,
  );
}
