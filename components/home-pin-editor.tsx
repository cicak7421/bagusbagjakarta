'use client';
import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Pin, Plus, Trash2 } from 'lucide-react';
import type { Product } from '@/lib/types';
import { MAX_PINS } from '@/lib/home-rank';

/**
 * Admin → Pengaturan → Urutan Beranda: pilih produk yang selalu tampil paling depan di beranda, urut sesuai daftar.
 * Produk lain diurutkan otomatis (klik + acak harian, lib/home-rank.ts).
 */
export function HomePinEditor({ products, pins, onChange }: { products: Product[]; pins: string[]; onChange: (pins: string[]) => void }) {
  const [q, setQ] = useState('');
  const byId = useMemo(() => new Map(products.map(p => [p.id, p])), [products]);
  const label = (p: Product) => `${p.name}${p.sku ? ` (${p.sku})` : ''}`;
  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return products.filter(p => p.is_active && !pins.includes(p.id) && label(p).toLowerCase().includes(s)).slice(0, 8);
  }, [q, products, pins]);
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= pins.length) return;
    const next = [...pins];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const shown = pins.filter(id => byId.has(id));

  return (
    <div className="tieredit">
      {shown.length === 0 && <p className="hint">Belum ada produk yang di-pin. Semua produk di beranda diurutkan otomatis.</p>}
      {shown.map((id, i) => {
        const p = byId.get(id)!;
        return (
          <div className="tierrow" key={id}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
              <b className="num">{i + 1}.</b>
              <Pin size={14} aria-hidden="true" />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label(p)}{!p.is_active && ' · tidak tampil'}</span>
            </span>
            <button type="button" className="navadd" aria-label="Naikkan" disabled={i === 0} onClick={() => move(i, -1)}><ChevronUp size={14} /></button>
            <button type="button" className="navadd" aria-label="Turunkan" disabled={i === shown.length - 1} onClick={() => move(i, 1)}><ChevronDown size={14} /></button>
            <button type="button" className="navadd dangerbtn" aria-label="Lepas pin" onClick={() => onChange(pins.filter(x => x !== id))}><Trash2 size={14} /></button>
          </div>
        );
      })}
      {shown.length < MAX_PINS && (
        <div>
          <input type="search" placeholder="Cari nama atau SKU untuk di-pin, mis. SP29" value={q} onChange={e => setQ(e.target.value)} aria-label="Cari produk untuk di-pin" />
          {matches.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6 }}>
              {matches.map(p => (
                <button key={p.id} type="button" className="navadd" style={{ justifyContent: 'flex-start' }} onClick={() => { onChange([...shown, p.id]); setQ(''); }}>
                  <Plus size={14} /> {label(p)}
                </button>
              ))}
            </div>
          )}
          {q.trim() && matches.length === 0 && <p className="hint">Tidak ada produk aktif yang cocok.</p>}
        </div>
      )}
      <p className="hint">Maksimal {MAX_PINS} produk. Tab Spunbond/Paperbag/Coolerbag juga menaruh produk yang di-pin paling depan.</p>
    </div>
  );
}
