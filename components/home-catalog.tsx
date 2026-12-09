'use client';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { CardProduct } from '@/lib/catalog';
import { ProductCard } from '@/components/product-card';

export type CatalogTab = { key: string; label: string; href: string; total: number; items: CardProduct[] };

/**
 * Homepage catalog: category tabs with counts over a dense product grid.
 * Every tab's products are in the server HTML (hidden tabs use the `hidden` attribute),
 * so crawlers and no-JS visitors still get all product links.
 */
export default function HomeCatalog({ tabs }: { tabs: CatalogTab[] }) {
  const [active, setActive] = useState(tabs[0]?.key ?? '');
  return (
    <div className="hc">
      <div className="hc-tabs" role="tablist" aria-label="Kategori produk">
        {tabs.map(t => (
          <button
            key={t.key} type="button" role="tab" id={`hc-tab-${t.key}`} aria-controls={`hc-panel-${t.key}`}
            aria-selected={active === t.key} className={active === t.key ? 'hc-tab on' : 'hc-tab'} onClick={() => setActive(t.key)}
          >
            {t.label} <span className="num">{t.total.toLocaleString('id-ID')}</span>
          </button>
        ))}
      </div>
      {tabs.map(t => (
        <div key={t.key} role="tabpanel" id={`hc-panel-${t.key}`} aria-labelledby={`hc-tab-${t.key}`} hidden={active !== t.key} className="hc-panel">
          <div className="hc-grid">{t.items.map(p => <ProductCard key={p.id} p={p} />)}</div>
          <div className="hc-more">
            <a className="btn btn-outline" href={t.href}>{t.key === 'all' ? `Lihat semua ${t.total.toLocaleString('id-ID')} produk` : `Lihat semua ${t.label.toLowerCase()}`} <ArrowRight size={16} aria-hidden="true" /></a>
          </div>
        </div>
      ))}
    </div>
  );
}
