'use client';
import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, MapPin, Package, Search, Store, Truck } from 'lucide-react';
import { money } from '@/lib/format';
import { fmtWeight, isPickup, loadShip, PICKUP_ID, PROVINCES, saveShip, tableQuote, weightGrams, type ShipDestination, type ShipOption, type ShipQuote } from '@/lib/shipping';

type Hit = { id: string; label: string; province: string };

/**
 * Pilih tujuan + layanan pengiriman, ongkir dihitung otomatis dari berat (30 g/pcs).
 * - `live`  : API kurir aktif di server → cari kecamatan, tarif langsung dari kurir.
 * - selain itu: pilih provinsi, tarif dari tabel (dihitung instan di browser, server menghitung ulang).
 * Pilihan disimpan di browser supaya estimasi di keranjang terbawa ke checkout.
 */
export default function ShippingPicker({ pcs, live, pickup = null, onChange, compact = false }: {
  pcs: number;
  live: boolean;
  /** Pilihan "Ambil di tempat" (ongkir Rp 0) kalau diaktifkan admin. */
  pickup?: ShipOption | null;
  onChange?: (v: { dest: ShipDestination | null; option: ShipOption | null; quote: ShipQuote | null; loading: boolean }) => void;
  compact?: boolean;
}) {
  const [dest, setDest] = useState<ShipDestination | null>(null);
  const [optId, setOptId] = useState<string | null>(null);
  const [quote, setQuote] = useState<ShipQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [searching, setSearching] = useState(false);
  const [mode, setMode] = useState<'search' | 'province'>(live ? 'search' : 'province');
  const reqId = useRef(0);

  // Muat pilihan terakhir
  useEffect(() => {
    const s = loadShip();
    if (s.dest) { setDest(s.dest); if (!s.dest.id) setMode('province'); }
    if (s.option) setOptId(s.option);
  }, []);

  // Hitung ongkir tiap tujuan / jumlah berubah
  useEffect(() => {
    if (!dest || pcs <= 0) { setQuote(null); return; }
    const id = ++reqId.current;
    if (!live || !dest.id) {
      setQuote(tableQuote(dest.province, pcs)); setErr(''); setLoading(false);
      return;
    }
    setLoading(true); setErr('');
    const t = setTimeout(async () => {
      try {
        const r = await fetch('/api/shipping', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dest, pcs }) });
        const j = await r.json();
        if (id !== reqId.current) return;
        if (!r.ok) { setQuote(null); setErr(j.error || 'Ongkir belum bisa dihitung.'); }
        else setQuote(j as ShipQuote);
      } catch { if (id === reqId.current) { setQuote(null); setErr('Tidak bisa menghitung ongkir. Cek koneksi internet.'); } }
      finally { if (id === reqId.current) setLoading(false); }
    }, 350);
    return () => clearTimeout(t);
  }, [dest, pcs, live]);

  // Pilih otomatis layanan termurah kalau pilihan lama tidak ada
  const option = optId === PICKUP_ID && pickup ? pickup : quote?.options.find(o => o.id === optId) ?? quote?.options[0] ?? null;
  const picked = isPickup(option);
  useEffect(() => {
    saveShip({ dest, option: option?.id ?? (optId === PICKUP_ID && !pickup ? null : optId) });
    onChange?.({ dest, option, quote, loading });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dest, option?.id, option?.cost, quote, loading]);

  // Cari kecamatan (API kurir)
  useEffect(() => {
    if (mode !== 'search' || q.trim().length < 3) { setHits([]); return; }
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const r = await fetch(`/api/shipping?q=${encodeURIComponent(q.trim())}`, { signal: ctl.signal });
        const j = await r.json();
        setHits(Array.isArray(j.results) ? j.results : []);
        if (j.error) setErr(j.error);
      } catch { /* dibatalkan */ }
      finally { setSearching(false); }
    }, 450);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q, mode]);

  const grams = weightGrams(pcs);

  return (
    <div className={compact ? 'shippick shippick--compact' : 'shippick'}>
      <p className="shippick-weight"><Package size={16} aria-hidden="true" /> Perkiraan berat paket <b className="num">{fmtWeight(grams)}</b> <span className="mute">{grams <= 1000 ? '(ongkir dihitung minimal 1 kg)' : `(dibulatkan jadi ${Math.ceil(grams / 1000)} kg untuk ongkir)`}</span></p>

      {pickup && (
        <div className="shippick-opts">
          <label className={picked ? 'shipopt is-on' : 'shipopt'}>
            <input type="radio" name="shipopt" checked={picked} onChange={() => setOptId(PICKUP_ID)} />
            <span className="shipopt-main"><b><Store size={15} aria-hidden="true" style={{ verticalAlign: '-2px' }} /> {pickup.courier}</b><small>{pickup.label} · {pickup.etd}</small></span>
            <span className="shipopt-cost num">Gratis</span>
            {picked && <Check size={16} className="shipopt-check" aria-hidden="true" />}
          </label>
          {picked && <button type="button" className="linkbtn" onClick={() => setOptId(null)}>Kirim pakai kurir saja</button>}
        </div>
      )}

      {picked ? null : mode === 'search' ? (
        <div className="shippick-search">
          <label className="field">
            <span>Kecamatan / kota tujuan</span>
            <span className="cat-search">
              <Search size={18} aria-hidden="true" />
              <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={dest?.label ? dest.label : 'Ketik min. 3 huruf, mis. Cipondoh'} autoComplete="off" aria-autocomplete="list" />
              {searching && <Loader2 size={18} className="spinning" aria-hidden="true" />}
            </span>
          </label>
          {hits.length > 0 && (
            <ul className="shippick-hits" role="listbox">
              {hits.map(h => (
                <li key={h.id}><button type="button" role="option" aria-selected={dest?.id === h.id} onClick={() => { setDest({ id: h.id, label: h.label, province: h.province }); setHits([]); setQ(''); }}>
                  <MapPin size={16} aria-hidden="true" /><span>{h.label}</span>
                </button></li>
              ))}
            </ul>
          )}
          {dest?.label && <p className="shippick-dest"><MapPin size={16} aria-hidden="true" /> <span>{dest.label}</span></p>}
          <button type="button" className="linkbtn" onClick={() => { setMode('province'); setDest(dest ? { province: dest.province } : null); }}>Pilih provinsi saja</button>
        </div>
      ) : (
        <label className="field">
          <span>Provinsi tujuan</span>
          <select className="input" value={dest?.province ?? ''} onChange={e => setDest(e.target.value ? { province: e.target.value } : null)} required={!compact}>
            <option value="">Pilih provinsi…</option>
            {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          {live && <button type="button" className="linkbtn" onClick={() => setMode('search')}>Cari kecamatan untuk tarif kurir yang lebih tepat</button>}
        </label>
      )}

      {err && <p className="msg msg--warn" role="alert"><Truck aria-hidden="true" /><span>{err}</span></p>}

      {picked ? null : loading ? (
        <div className="shippick-opts" aria-busy="true"><span className="skel shippick-skel" /><span className="skel shippick-skel" /></div>
      ) : quote && quote.options.length > 0 ? (
        <fieldset className="shippick-opts">
          <legend className="vh">Layanan pengiriman</legend>
          {quote.options.map(o => (
            <label key={o.id} className={option?.id === o.id ? 'shipopt is-on' : 'shipopt'}>
              <input type="radio" name="shipopt" checked={option?.id === o.id} onChange={() => setOptId(o.id)} />
              <span className="shipopt-main"><b>{o.id.startsWith('tabel:') ? o.courier : `${o.courier} ${o.service}`}</b><small>{o.label} · estimasi {o.etd}</small></span>
              <span className="shipopt-cost num">{money(o.cost)}</span>
              {option?.id === o.id && <Check size={16} className="shipopt-check" aria-hidden="true" />}
            </label>
          ))}
          <p className="hintline">{quote.source === 'live' ? 'Tarif langsung dari kurir.' : 'Tarif estimasi dari gudang Jakarta/Tangerang.'} Ongkir final dihitung otomatis saat pesanan dibuat.</p>
        </fieldset>
      ) : null}
    </div>
  );
}
