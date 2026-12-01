'use client';
import { Plus, Trash2 } from 'lucide-react';
import { MAX_PERCENT, MAX_TIERS, type DiscountTier } from '@/lib/discounts';

/** Editor baris tier diskon bertingkat: "mulai X pcs → diskon Y%". Dipakai untuk tier global & per produk. */
export function TierRows({ tiers, onChange, example = 1000 }: { tiers: DiscountTier[]; onChange: (t: DiscountTier[]) => void; example?: number }) {
  const set = (i: number, d: Partial<DiscountTier>) => onChange(tiers.map((t, j) => (j === i ? { ...t, ...d } : t)));
  const sorted = [...tiers].filter(t => t.min_qty > 0 && t.percent > 0).sort((a, b) => a.min_qty - b.min_qty);
  return (
    <div className="tieredit">
      {tiers.length === 0 && <p className="hint">Belum ada tier. Klik “Tambah tier”.</p>}
      {tiers.map((t, i) => (
        <div className="tierrow" key={i}>
          <label>Mulai dari<span><input type="number" min={1} value={t.min_qty || ''} placeholder="500" onChange={e => set(i, { min_qty: Math.max(0, Math.floor(+e.target.value) || 0) })} /> pcs</span></label>
          <label>Diskon<span><input type="number" min={0} max={MAX_PERCENT} step={0.5} value={t.percent || ''} placeholder="5" onChange={e => set(i, { percent: Math.min(MAX_PERCENT, Math.max(0, +e.target.value || 0)) })} /> %</span></label>
          <button type="button" className="navadd dangerbtn" aria-label="Hapus tier" onClick={() => onChange(tiers.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
        </div>
      ))}
      <button type="button" className="navadd" disabled={tiers.length >= MAX_TIERS} onClick={() => {
        const last = sorted[sorted.length - 1];
        onChange([...tiers, last ? { min_qty: last.min_qty * 2, percent: Math.min(MAX_PERCENT, last.percent + 5) } : { min_qty: 500, percent: 5 }]);
      }}><Plus size={14} /> Tambah tier</button>
      {sorted.length > 0 && (
        <p className="hint">Contoh: produk Rp 10.000/pcs dibeli {example.toLocaleString('id-ID')} pcs (satu varian) → {(() => {
          const pct = sorted.filter(t => example >= t.min_qty).reduce((a, t) => Math.max(a, t.percent), 0);
          return pct ? `diskon ${pct}%, jadi Rp ${Math.round(10000 * (100 - pct) / 100).toLocaleString('id-ID')}/pcs` : 'belum dapat diskon';
        })()}.</p>
      )}
    </div>
  );
}

/** Pengaturan diskon per produk: ikut global / tanpa diskon / tier khusus. */
export function ProductTierSetting({ value, global, onChange }: { value: DiscountTier[] | null | undefined; global: DiscountTier[]; onChange: (v: DiscountTier[] | null) => void }) {
  const mode = value === null || value === undefined ? 'global' : value.length === 0 ? 'none' : 'custom';
  return (
    <div className="vedit">
      <div className="vhead"><b>Diskon bertingkat</b>
        <select value={mode} onChange={e => onChange(e.target.value === 'global' ? null : e.target.value === 'none' ? [] : (global.length ? global.map(t => ({ ...t })) : [{ min_qty: 500, percent: 5 }]))}>
          <option value="global">Ikut diskon global</option>
          <option value="none">Tanpa diskon</option>
          <option value="custom">Khusus produk ini</option>
        </select>
      </div>
      {mode === 'global' && <p className="hint">{global.length ? `Global: ${global.map(t => `≥${t.min_qty.toLocaleString('id-ID')} pcs −${t.percent}%`).join(' · ')}` : 'Diskon global belum diatur (Admin → Website).'}</p>}
      {mode === 'none' && <p className="hint">Produk ini tidak mendapat diskon bertingkat.</p>}
      {mode === 'custom' && value && <TierRows tiers={value} onChange={onChange} />}
    </div>
  );
}
