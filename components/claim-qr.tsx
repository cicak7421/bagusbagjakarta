'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Download, ExternalLink, Globe, MessageCircle } from 'lucide-react';

type Notify = (msg: string, kind?: 'success' | 'error' | 'info') => void;

/** Satu QR siap cetak: pratinjau + unduh PNG (1200 px) / SVG (tajam untuk percetakan). */
function QrCard({ label, icon, url, file, notify }: { label: string; icon: React.ReactNode; url: string; file: string; notify: Notify }) {
  const [img, setImg] = useState('');
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(url, { margin: 2, width: 480, errorCorrectionLevel: 'M' }).then(u => { if (live) setImg(u); }).catch(() => setImg(''));
    return () => { live = false; };
  }, [url]);

  const save = (href: string, name: string) => { const a = document.createElement('a'); a.href = href; a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
  async function png() {
    try { save(await QRCode.toDataURL(url, { margin: 2, width: 1200, errorCorrectionLevel: 'M' }), `${file}.png`); }
    catch { notify('Gagal membuat QR.', 'error'); }
  }
  async function svg() {
    try {
      const s = await QRCode.toString(url, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' });
      const href = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }));
      save(href, `${file}.svg`); setTimeout(() => URL.revokeObjectURL(href), 2000);
    } catch { notify('Gagal membuat QR.', 'error'); }
  }
  return (
    <div className="cqr-card">
      <b className="cqr-label">{icon} {label}</b>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {img ? <img src={img} alt={`QR ${label}`} width={180} height={180} /> : <span className="cqr-skel" />}
      <span className="cqr-url" title={url}>{url}</span>
      <span className="cqr-actions">
        <button type="button" className="navadd" onClick={png}><Download size={14} /> PNG</button>
        <button type="button" className="navadd" onClick={svg}><Download size={14} /> SVG</button>
        <button type="button" className="navadd" aria-label={`Salin link ${label}`} onClick={() => { navigator.clipboard?.writeText(url); notify('Link disalin.', 'info'); }}><Copy size={14} /></button>
        <a className="navadd" href={url} target="_blank" rel="noopener noreferrer" aria-label={`Buka link ${label}`}><ExternalLink size={14} /></a>
      </span>
    </div>
  );
}

/** Panel QR untuk kartu/brosur: QR "Website" ke halaman klaim + QR "WhatsApp" ke chat admin, plus statistik. */
export default function ClaimQr({ code, siteLink, waLink, scans, used, value, notify, money }: {
  code: string; siteLink: string; waLink: string | null; scans: number; used: number; value: number; notify: Notify; money: (n: number) => string;
}) {
  const rate = scans > 0 ? Math.round((used / scans) * 100) : 0;
  return (
    <div className="cqr">
      <dl className="cqr-stats">
        <div><dt>Dibuka (scan/klik)</dt><dd>{scans.toLocaleString('id-ID')}</dd></div>
        <div><dt>Diklaim (pesanan)</dt><dd>{used.toLocaleString('id-ID')}</dd></div>
        <div><dt>Konversi</dt><dd>{rate}%</dd></div>
        <div><dt>Nilai hadiah</dt><dd>{money(value)}</dd></div>
      </dl>
      <div className="cqr-grid">
        <QrCard label="Website" icon={<Globe size={15} />} url={siteLink} file={`QR-${code}-website`} notify={notify} />
        {waLink ? <QrCard label="WhatsApp" icon={<MessageCircle size={15} />} url={waLink} file={`QR-${code}-whatsapp`} notify={notify} />
          : <p className="hint">Nomor WhatsApp belum diisi di Pengaturan → Website, jadi QR WhatsApp belum bisa dibuat.</p>}
      </div>
      <p className="hint">Tempel QR ini di desain kartu. SVG paling tajam untuk percetakan. Pembeli yang scan QR Website langsung dapat kode {code} terpasang otomatis di keranjang dan checkout.</p>
    </div>
  );
}
