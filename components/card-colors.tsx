'use client';
import { useState } from 'react';
import { Images } from 'lucide-react';
import type { CardProduct } from '@/lib/catalog';
import { responsiveImg } from '@/lib/img';

const SIZES = '(max-width: 639px) 50vw, (max-width: 1199px) 33vw, 300px';

/**
 * Foto kartu produk + titik warna. Memilih titik warna mengganti foto kartu (kalau warna itu punya foto)
 * dan link kartu membuka halaman produk dengan warna tersebut terpilih (?warna=…).
 */
export function CardMedia({ p, priority, out }: { p: CardProduct; priority: boolean | 'high'; out: boolean }) {
  const [ci, setCi] = useState(-1);
  const img = (ci >= 0 && p.colors[ci]?.image) || p.image;
  const has2 = !!p.image2 && ci < 0;
  return (
    <div className={has2 ? 'pc-img has2' : 'pc-img'}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {img && <img key={img} {...responsiveImg(img, [256, 384, 640], SIZES)} alt="" width={600} height={600} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority === 'high' ? 'high' : undefined} decoding="async" />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {has2 && <img className="pc-img2" {...responsiveImg(p.image2, [256, 384, 640], SIZES)} alt="" width={600} height={600} loading="lazy" decoding="async" />}
      {out && <span className="badge badge--ink pc-flag">Stok habis</span>}
      {has2 && <span className="pc-count" aria-hidden="true"><Images size={14} /></span>}
      {p.colors.length > 1 && (
        <div className="pc-colors" role="radiogroup" aria-label={`Warna ${p.name}`}>
          {p.colors.map((c, i) => (
            <button key={c.name + i} type="button" role="radio" aria-checked={ci === i} aria-label={c.name} title={c.name}
              className={ci === i ? 'pc-dot on' : 'pc-dot'} style={{ background: c.hex }}
              onClick={e => { e.preventDefault(); e.stopPropagation(); setCi(ci === i ? -1 : i); }}
              onMouseEnter={() => c.image && setCi(i)} />
          ))}
        </div>
      )}
      <a className="pc-colorlink" href={ci >= 0 ? `/produk/${p.slug}?warna=${encodeURIComponent(p.colors[ci].name)}` : `/produk/${p.slug}`} tabIndex={-1} aria-hidden="true" />
    </div>
  );
}
