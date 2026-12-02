'use client';
import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Save, Store, Truck } from 'lucide-react';
import { COURIERS, normalizeShipSettings, type ShipSettings } from '@/lib/shipping';

type Notify = (msg: string, kind?: 'success' | 'error' | 'info') => void;

/**
 * Admin → Website → Pengiriman: matikan kurir tertentu dan aktifkan "Ambil di tempat" (ongkir Rp 0).
 * Disimpan di kolom site_settings.shipping_settings (supabase/shipping-settings.sql), terpisah dari tombol simpan pengaturan lain.
 */
export default function ShippingAdmin({ supabase, settingsId, initial, available, notify, explain, refreshSite, onDirtyChange }: {
  supabase: SupabaseClient; settingsId?: string; initial: ShipSettings; available: boolean;
  notify: Notify; explain: (e: unknown) => string; refreshSite: () => void; onDirtyChange?: (dirty: boolean) => void;
}) {
  const [s, setS] = useState<ShipSettings>(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(s) !== saved;
  const allOff = s.disabled.length === COURIERS.length;
  useEffect(() => { onDirtyChange?.(dirty); }, [dirty, onDirtyChange]);

  const toggle = (code: string) => setS(x => ({ ...x, disabled: x.disabled.includes(code) ? x.disabled.filter(c => c !== code) : [...x.disabled, code] }));
  const setPickup = (d: Partial<ShipSettings['pickup']>) => setS(x => ({ ...x, pickup: { ...x.pickup, ...d } }));

  async function save() {
    if (busy) return;
    const clean = normalizeShipSettings(s);
    if (allOff && !clean.pickup.enabled) return notify('Minimal satu kurir aktif, atau aktifkan Ambil di tempat.', 'error');
    if (clean.pickup.enabled && !clean.pickup.address) return notify('Isi alamat pengambilan untuk Ambil di tempat.', 'error');
    if (!settingsId) return notify('Pengaturan website belum termuat. Muat ulang halaman admin.', 'error');
    setBusy(true);
    try {
      const { data, error } = await supabase.from('site_settings').update({ shipping_settings: clean, updated_at: new Date().toISOString() }).eq('id', settingsId).select('id');
      if (error) {
        const missing = /shipping_settings/.test(error.message) && /column|schema cache/i.test(error.message);
        return notify(missing ? 'Kolom pengaturan pengiriman belum ada di database. Jalankan supabase/shipping-settings.sql di Supabase SQL Editor, lalu coba lagi.' : `Gagal menyimpan pengiriman: ${explain(error)}`, 'error');
      }
      if (!data?.length) return notify('Gagal menyimpan: database tidak mengubah data apa pun. Pastikan akun ini terdaftar sebagai admin.', 'error');
      setS(clean); setSaved(JSON.stringify(clean)); refreshSite();
      notify('Pengaturan pengiriman tersimpan. Berlaku di keranjang & checkout dalam ±1 menit.', 'success');
    } catch (e) { notify(`Gagal menyimpan pengiriman: ${explain(e)}`, 'error'); }
    finally { setBusy(false); }
  }

  return (
    <section className="acard shipadm" id="set-kirim" aria-labelledby="set-kirim-h">
      <div className="acard-head">
        <span className="acard-ic" aria-hidden="true"><Truck /></span>
        <div><h2 id="set-kirim-h">Pengiriman</h2><p className="hint">Pilih jasa kirim yang ditawarkan ke pembeli, dan aktifkan Ambil di tempat kalau pembeli boleh mengambil sendiri (ongkir Rp 0). Bagian ini punya tombol simpan sendiri.</p></div>
      </div>
      <div className="acard-body">
      {!available && <p className="shipadm-warn">Kolom database untuk pengaturan ini belum dibuat. Saat ini semua kurir aktif dan Ambil di tempat nonaktif. Jalankan <code>supabase/shipping-settings.sql</code> di Supabase SQL Editor supaya bisa disimpan.</p>}

      <h3><Truck size={16} aria-hidden="true" /> Jasa kirim</h3>
      <div className="shipadm-couriers">
        {COURIERS.map(c => {
          const on = !s.disabled.includes(c.code);
          return (
            <button key={c.code} type="button" className={on ? 'shipadm-c on' : 'shipadm-c'} aria-pressed={on} onClick={() => toggle(c.code)}>
              <span className="shipadm-sw" aria-hidden="true" /> {c.label} <small>{on ? 'Aktif' : 'Mati'}</small>
            </button>
          );
        })}
      </div>
      <p className="hint">Berlaku untuk tarif langsung dari kurir. Kalau layanan kurir sedang gangguan, pembeli tetap melihat tarif perkiraan per provinsi.</p>

      <h3><Store size={16} aria-hidden="true" /> Ambil di tempat</h3>
      <label className="atoggle"><input type="checkbox" checked={s.pickup.enabled} onChange={e => setPickup({ enabled: e.target.checked })} /><span><b>Tawarkan Ambil di tempat</b><small>Ongkir Rp 0, pembeli mengambil sendiri</small></span></label>
      {s.pickup.enabled && (
        <div className="agrid">
          <label className="afield"><span className="afield-l">Alamat pengambilan</span><input value={s.pickup.address} maxLength={200} placeholder="mis. Gudang Bagus-Bagus, Jl. … Tangerang" onChange={e => setPickup({ address: e.target.value })} /></label>
          <label className="afield"><span className="afield-l">Catatan / jam ambil (opsional)</span><input value={s.pickup.note} maxLength={200} placeholder="mis. Senin–Sabtu 09.00–17.00, konfirmasi via WhatsApp" onChange={e => setPickup({ note: e.target.value })} /></label>
        </div>
      )}

      <div className="acard-foot">
        <span className="hint">{dirty ? 'Ada perubahan pengiriman yang belum disimpan.' : 'Pengaturan pengiriman tersimpan.'}</span>
        <button className="primary" onClick={save} disabled={busy || !dirty}>{busy ? <><span className="spin" /> Menyimpan…</> : <><Save size={16} /> Simpan pengiriman</>}</button>
      </div>
      </div>
    </section>
  );
}
