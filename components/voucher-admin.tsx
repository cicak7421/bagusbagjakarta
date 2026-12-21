'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Copy, Gift, Pencil, Plus, Power, QrCode, Save, TicketPercent, Trash2, X } from 'lucide-react';
import type { Product } from '@/lib/types';
import { money } from '@/lib/format';
import { VOUCHER_CODE_RE, type Voucher, type VoucherKind } from '@/lib/vouchers';
import { claimTitle, claimUrl, claimWaText, waUrl } from '@/lib/claim-text';
import ClaimQr from '@/components/claim-qr';

type Notify = (msg: string, kind?: 'success' | 'error' | 'info') => void;

/** Form voucher (angka disimpan sebagai teks supaya input boleh kosong saat diketik). */
type Draft = {
  id?: string; code: string; kind: VoucherKind; percent: string;
  product_id: string; color_name: string; motif_name: string; size_name: string; free_qty: string;
  min_subtotal: string; starts_at: string; ends_at: string; max_uses: string; max_per_user: string; is_active: boolean; note: string;
  claim_page: boolean; claim_title: string; claim_wa_text: string;
};
const EMPTY: Draft = { code: '', kind: 'percent', percent: '10', product_id: '', color_name: '', motif_name: '', size_name: '', free_qty: '1', min_subtotal: '', starts_at: '', ends_at: '', max_uses: '', max_per_user: '1', is_active: true, note: '', claim_page: false, claim_title: '', claim_wa_text: '' };

/** ISO → nilai input datetime-local (WIB). */
const toLocal = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(new Date(iso).getTime() + 7 * 3600_000);
  return d.toISOString().slice(0, 16);
};
/** Nilai input datetime-local (dianggap WIB) → ISO. */
const fromLocal = (v: string) => (v ? new Date(`${v}:00+07:00`).toISOString() : null);
const fmtDate = (iso: string | null) => (iso ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(iso)) : '');
const randomCode = () => 'BB' + Array.from(crypto.getRandomValues(new Uint8Array(6)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');

function explainVoucher(msg: string) {
  if (/vouchers_code_key|duplicate/i.test(msg)) return 'Kode ini sudah dipakai voucher lain. Pakai kode berbeda.';
  if (/claim_page|claim_title|claim_wa_text|scan_count/i.test(msg)) return 'Kolom halaman klaim QR belum ada. Jalankan supabase/voucher-claim.sql di Supabase SQL Editor.';
  if (/relation .*vouchers|schema cache|does not exist/i.test(msg)) return 'Tabel voucher belum ada di database. Jalankan supabase/vouchers.sql di Supabase SQL Editor.';
  if (/row-level security|permission denied/i.test(msg)) return 'Ditolak database: akun ini belum terdaftar sebagai admin.';
  return msg;
}

/**
 * Admin → Voucher: buat kode voucher diskon persen atau bonus barang gratis (supabase/vouchers.sql).
 * Pemakaian dihitung dari pesanan yang tidak dibatalkan; pesanan batal mengembalikan kuota & stok bonus.
 */
export default function VoucherAdmin({ supabase, products, notify, waNumber = '' }: { supabase: SupabaseClient; products: Product[]; notify: Notify; waNumber?: string }) {
  const [qrOpen, setQrOpen] = useState<string | null>(null);
  const [list, setList] = useState<Voucher[] | null>(null);
  const [usage, setUsage] = useState<Record<string, { n: number; value: number }>>({});
  const [missing, setMissing] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [v, r] = await Promise.all([
      supabase.from('vouchers').select('*').order('created_at', { ascending: false }),
      supabase.from('voucher_redemptions').select('voucher_id,discount_amount,orders(status)').limit(5000),
    ]);
    if (v.error) { setMissing(/relation|schema cache|does not exist/i.test(v.error.message)); if (!/relation|schema cache|does not exist/i.test(v.error.message)) notify(`Gagal memuat voucher: ${explainVoucher(v.error.message)}`, 'error'); setList([]); return; }
    setMissing(false);
    setList((v.data ?? []).map(x => ({ ...x, percent: Number(x.percent) || 0, min_subtotal: Number(x.min_subtotal) || 0 })) as Voucher[]);
    const u: Record<string, { n: number; value: number }> = {};
    for (const row of (r.data ?? []) as { voucher_id: string | null; discount_amount: number | string; orders: { status: string } | { status: string }[] | null }[]) {
      const st = Array.isArray(row.orders) ? row.orders[0]?.status : row.orders?.status;
      if (!row.voucher_id || st === 'cancelled') continue;
      const e = (u[row.voucher_id] ??= { n: 0, value: 0 });
      e.n += 1; e.value += Number(row.discount_amount) || 0;
    }
    setUsage(u);
  }, [supabase, notify]);
  useEffect(() => { load(); }, [load]);

  const product = useMemo(() => products.find(p => p.id === draft?.product_id) ?? null, [products, draft?.product_id]);
  const productName = (id: string | null) => products.find(p => p.id === id)?.name ?? 'Produk dihapus';
  const set = (d: Partial<Draft>) => setDraft(x => (x ? { ...x, ...d } : x));

  const edit = (v: Voucher) => setDraft({
    id: v.id, code: v.code, kind: v.kind, percent: String(v.percent || ''), product_id: v.product_id ?? '',
    color_name: v.color_name ?? '', motif_name: v.motif_name ?? '', size_name: v.size_name ?? '', free_qty: String(v.free_qty || 1),
    min_subtotal: v.min_subtotal ? String(v.min_subtotal) : '', starts_at: toLocal(v.starts_at), ends_at: toLocal(v.ends_at),
    max_uses: v.max_uses ? String(v.max_uses) : '', max_per_user: v.max_per_user ? String(v.max_per_user) : '', is_active: v.is_active, note: v.note ?? '',
    claim_page: !!v.claim_page, claim_title: v.claim_title ?? '', claim_wa_text: v.claim_wa_text ?? '',
  });

  async function save() {
    if (!draft || busy) return;
    const code = draft.code.trim().toUpperCase();
    if (!VOUCHER_CODE_RE.test(code)) return notify('Kode voucher 3-32 karakter: huruf besar, angka, - atau _ (tanpa spasi).', 'error');
    const pct = Math.round(Number(draft.percent) * 100) / 100;
    if (draft.kind === 'percent' && !(pct > 0 && pct <= 90)) return notify('Diskon persen harus antara 0,01 dan 90.', 'error');
    const qty = Math.floor(Number(draft.free_qty));
    if (draft.kind === 'free_item') {
      if (!product) return notify('Pilih produk bonusnya dulu.', 'error');
      if (!(qty >= 1 && qty <= 10000)) return notify('Jumlah bonus 1 sampai 10.000 pcs.', 'error');
      if (product.colors.length && !draft.color_name) return notify('Pilih warna produk bonus.', 'error');
      if (product.motifs.length && !draft.motif_name) return notify('Pilih motif produk bonus.', 'error');
      if (product.sizes.length && !draft.size_name) return notify('Pilih ukuran produk bonus.', 'error');
    }
    const num = (s: string) => (s.trim() === '' ? null : Math.floor(Number(s)));
    const maxUses = num(draft.max_uses), perUser = num(draft.max_per_user), min = Number(draft.min_subtotal || 0);
    if ((maxUses !== null && !(maxUses > 0)) || (perUser !== null && !(perUser > 0))) return notify('Batas pemakaian harus angka di atas 0, atau kosongkan untuk tanpa batas.', 'error');
    if (!(min >= 0)) return notify('Minimal belanja tidak valid.', 'error');
    const starts = fromLocal(draft.starts_at), ends = fromLocal(draft.ends_at);
    if (starts && ends && ends <= starts) return notify('Tanggal berakhir harus setelah tanggal mulai.', 'error');

    const row = {
      code, kind: draft.kind, percent: draft.kind === 'percent' ? pct : 0,
      product_id: draft.kind === 'free_item' ? draft.product_id : null,
      color_name: draft.kind === 'free_item' && product?.colors.length ? draft.color_name : null,
      motif_name: draft.kind === 'free_item' && product?.motifs.length ? draft.motif_name : null,
      size_name: draft.kind === 'free_item' && product?.sizes.length ? draft.size_name : null,
      free_qty: draft.kind === 'free_item' ? qty : 1,
      min_subtotal: min, starts_at: starts, ends_at: ends, max_uses: maxUses, max_per_user: perUser,
      is_active: draft.is_active, note: draft.note.trim().slice(0, 200),
      claim_page: draft.claim_page, claim_title: draft.claim_title.trim().slice(0, 80), claim_wa_text: draft.claim_wa_text.trim().slice(0, 300),
    };
    setBusy(true);
    try {
      const q = draft.id ? supabase.from('vouchers').update(row).eq('id', draft.id).select('id') : supabase.from('vouchers').insert(row).select('id');
      const { data, error } = await q;
      if (error) return notify(`Gagal menyimpan voucher: ${explainVoucher(error.message)}`, 'error');
      if (!data?.length) return notify('Gagal menyimpan: database tidak mengubah data apa pun.', 'error');
      notify(`Voucher ${code} tersimpan${draft.is_active ? ' dan langsung bisa dipakai di checkout' : ' (nonaktif)'}.`, 'success');
      setDraft(null); load();
    } finally { setBusy(false); }
  }

  async function toggle(v: Voucher) {
    const { error } = await supabase.from('vouchers').update({ is_active: !v.is_active }).eq('id', v.id);
    if (error) return notify(`Gagal mengubah voucher: ${explainVoucher(error.message)}`, 'error');
    notify(`Voucher ${v.code} ${v.is_active ? 'dinonaktifkan' : 'diaktifkan'}.`, 'success'); load();
  }
  async function remove(v: Voucher) {
    if (!confirm(`Hapus voucher ${v.code}?${usage[v.id]?.n ? `\n\nSudah dipakai di ${usage[v.id].n} pesanan. Riwayat di pesanan tetap ada.` : ''}`)) return;
    const { error } = await supabase.from('vouchers').delete().eq('id', v.id);
    if (error) return notify(`Gagal menghapus voucher: ${explainVoucher(error.message)}`, 'error');
    notify(`Voucher ${v.code} dihapus.`, 'success'); load();
  }

  const status = (v: Voucher) => {
    const now = Date.now();
    if (!v.is_active) return { t: 'Nonaktif', c: 'off' };
    if (v.ends_at && new Date(v.ends_at).getTime() < now) return { t: 'Kedaluwarsa', c: 'off' };
    if (v.starts_at && new Date(v.starts_at).getTime() > now) return { t: 'Terjadwal', c: 'wait' };
    if (v.max_uses && (usage[v.id]?.n ?? 0) >= v.max_uses) return { t: 'Kuota habis', c: 'off' };
    return { t: 'Aktif', c: 'on' };
  };

  return (
    <div className="vadm">
      {missing && <p className="shipadm-warn">Tabel voucher belum ada di database. Jalankan <code>supabase/vouchers.sql</code> di Supabase SQL Editor dulu.</p>}

      {draft ? (
        <section className="acard" aria-labelledby="vform-h">
          <div className="acard-head">
            <span className="acard-ic" aria-hidden="true">{draft.kind === 'percent' ? <TicketPercent /> : <Gift />}</span>
            <div><h2 id="vform-h">{draft.id ? `Ubah voucher ${draft.code}` : 'Voucher baru'}</h2><p className="hint">Pembeli memasukkan kode ini di halaman checkout. Satu pesanan hanya bisa memakai satu voucher.</p></div>
          </div>
          <div className="acard-body">
            <div className="vadm-kind" role="radiogroup" aria-label="Jenis voucher">
              <button type="button" role="radio" aria-checked={draft.kind === 'percent'} className={draft.kind === 'percent' ? 'on' : ''} onClick={() => set({ kind: 'percent' })}><TicketPercent size={18} /><span><b>Diskon persen</b><small>Potong X% dari harga barang</small></span></button>
              <button type="button" role="radio" aria-checked={draft.kind === 'free_item'} className={draft.kind === 'free_item' ? 'on' : ''} onClick={() => set({ kind: 'free_item' })}><Gift size={18} /><span><b>Gratis barang</b><small>Bonus produk tertentu, Rp 0</small></span></button>
            </div>
            <div className="agrid">
              <label className="afield"><span className="afield-l">Kode voucher</span>
                <span className="vadm-code"><input value={draft.code} maxLength={32} placeholder="HEMAT10" autoCapitalize="characters" spellCheck={false} onChange={e => set({ code: e.target.value.toUpperCase().replace(/\s+/g, '') })} /><button type="button" className="navadd" onClick={() => set({ code: randomCode() })}>Acak</button></span>
                <small>Huruf besar, angka, - atau _. Contoh HEMAT10, LEBARAN-25.</small></label>
              {draft.kind === 'percent' ? (
                <label className="afield"><span className="afield-l">Diskon (%)</span><input type="number" min={0.5} max={90} step={0.5} value={draft.percent} onChange={e => set({ percent: e.target.value })} /><small>Dari harga barang setelah diskon grosir. Ongkir tidak ikut didiskon.</small></label>
              ) : (
                <label className="afield"><span className="afield-l">Jumlah bonus (pcs)</span><input type="number" min={1} max={10000} value={draft.free_qty} onChange={e => set({ free_qty: e.target.value })} /><small>Stok produk bonus berkurang saat pesanan dibuat.</small></label>
              )}
            </div>
            {draft.kind === 'free_item' && (
              <div className="agrid">
                <label className="afield wide"><span className="afield-l">Produk bonus</span>
                  <select value={draft.product_id} onChange={e => set({ product_id: e.target.value, color_name: '', motif_name: '', size_name: '' })}>
                    <option value="">Pilih produk…</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}{p.sku ? ` (${p.sku})` : ''}{p.is_active ? '' : ' · nonaktif'}</option>)}
                  </select></label>
                {product && product.sizes.length > 0 && <label className="afield"><span className="afield-l">Ukuran</span><select value={draft.size_name} onChange={e => set({ size_name: e.target.value })}><option value="">Pilih ukuran…</option>{product.sizes.map(o => <option key={o.name} value={o.name}>{o.name}</option>)}</select></label>}
                {product && product.colors.length > 0 && <label className="afield"><span className="afield-l">Warna</span><select value={draft.color_name} onChange={e => set({ color_name: e.target.value })}><option value="">Pilih warna…</option>{product.colors.map(o => <option key={o.name} value={o.name}>{o.name}</option>)}</select></label>}
                {product && product.motifs.length > 0 && <label className="afield"><span className="afield-l">Motif</span><select value={draft.motif_name} onChange={e => set({ motif_name: e.target.value })}><option value="">Pilih motif…</option>{product.motifs.map(o => <option key={o.name} value={o.name}>{o.name}</option>)}</select></label>}
              </div>
            )}
            <div className="agrid">
              <label className="afield"><span className="afield-l">Minimal belanja (Rp, opsional)</span><input type="number" min={0} step={1000} placeholder="0 = tanpa minimal" value={draft.min_subtotal} onChange={e => set({ min_subtotal: e.target.value })} /><small>Dihitung dari harga barang, belum termasuk ongkir.</small></label>
              <label className="afield"><span className="afield-l">Kuota total (opsional)</span><input type="number" min={1} placeholder="Kosong = tanpa batas" value={draft.max_uses} onChange={e => set({ max_uses: e.target.value })} /><small>Berapa pesanan yang boleh memakai kode ini.</small></label>
              <label className="afield"><span className="afield-l">Maks. per pembeli (opsional)</span><input type="number" min={1} placeholder="Kosong = tanpa batas" value={draft.max_per_user} onChange={e => set({ max_per_user: e.target.value })} /><small>Default 1 kali per akun.</small></label>
              <label className="afield"><span className="afield-l">Catatan internal (opsional)</span><input maxLength={200} placeholder="mis. promo IG Desember" value={draft.note} onChange={e => set({ note: e.target.value })} /></label>
              <label className="afield"><span className="afield-l">Mulai berlaku (WIB, opsional)</span><input type="datetime-local" value={draft.starts_at} onChange={e => set({ starts_at: e.target.value })} /></label>
              <label className="afield"><span className="afield-l">Berakhir (WIB, opsional)</span><input type="datetime-local" value={draft.ends_at} onChange={e => set({ ends_at: e.target.value })} /></label>
            </div>
            <div className="vadm-claim">
              <label className="atoggle"><input type="checkbox" checked={draft.claim_page} onChange={e => set({ claim_page: e.target.checked })} /><span><b>Halaman klaim + QR</b><small>{draft.claim_page ? `Pembeli bisa scan QR / buka ${claimUrl(draft.code || 'KODE')}, kodenya otomatis terpasang` : 'Kode hanya bisa diketik manual di checkout (rahasia)'}</small></span></label>
              {draft.claim_page && (
                <div className="agrid">
                  <label className="afield"><span className="afield-l">Judul hadiah (opsional)</span><input maxLength={80} placeholder={claimTitle('', draft.kind, Number(draft.percent) || 0, product?.name)} value={draft.claim_title} onChange={e => set({ claim_title: e.target.value })} /><small>Tampil besar di halaman klaim, mis. FREE Goodie Bag.</small></label>
                  <label className="afield"><span className="afield-l">Teks WhatsApp (opsional)</span><input maxLength={300} placeholder={claimWaText(draft.code || 'KODE', claimTitle(draft.claim_title, draft.kind, Number(draft.percent) || 0, product?.name), '', Number(draft.min_subtotal) || 0)} value={draft.claim_wa_text} onChange={e => set({ claim_wa_text: e.target.value })} /><small>Pesan otomatis saat scan QR WhatsApp.</small></label>
                </div>
              )}
            </div>
            <label className="atoggle"><input type="checkbox" checked={draft.is_active} onChange={e => set({ is_active: e.target.checked })} /><span><b>Voucher aktif</b><small>{draft.is_active ? 'Bisa dipakai pembeli' : 'Tidak bisa dipakai'}</small></span></label>
            <div className="acard-foot">
              <button type="button" className="navadd" onClick={() => setDraft(null)} disabled={busy}><X size={14} /> Batal</button>
              <button type="button" className="primary" onClick={save} disabled={busy}>{busy ? <><span className="spin" /> Menyimpan…</> : <><Save size={16} /> Simpan voucher</>}</button>
            </div>
          </div>
        </section>
      ) : (
        <div className="vadm-top">
          <p className="hint">Buat kode untuk diskon persen atau bonus barang gratis. Pembeli memasukkannya di checkout, dan potongannya langsung masuk ke total pesanan.</p>
          <button type="button" className="primary" onClick={() => setDraft({ ...EMPTY })} disabled={missing}><Plus size={16} /> Voucher baru</button>
        </div>
      )}

      {list === null ? <p className="hint">Memuat voucher…</p> : list.length === 0 ? (!missing && <p className="hint vadm-empty">Belum ada voucher.</p>) : (
        <ul className="vadm-list">
          {list.map(v => {
            const st = status(v); const u = usage[v.id];
            return (
              <li key={v.id} className={`vadm-row st-${st.c}`}>
                <span className="vadm-ic" aria-hidden="true">{v.kind === 'percent' ? <TicketPercent size={18} /> : <Gift size={18} />}</span>
                <span className="vadm-main">
                  <span className="vadm-title"><b>{v.code}</b><button type="button" className="vadm-copy" aria-label={`Salin kode ${v.code}`} onClick={() => { navigator.clipboard?.writeText(v.code); notify(`Kode ${v.code} disalin.`, 'info'); }}><Copy size={13} /></button><span className={`vadm-st ${st.c}`}>{st.t}</span></span>
                  <small>{v.kind === 'percent' ? `Diskon ${v.percent.toLocaleString('id-ID')}%` : `Gratis ${v.free_qty.toLocaleString('id-ID')} pcs ${productName(v.product_id)}${[v.size_name, v.color_name, v.motif_name].filter(Boolean).length ? ` (${[v.size_name, v.color_name, v.motif_name].filter(Boolean).join(' · ')})` : ''}`}
                    {v.min_subtotal > 0 ? ` · min. belanja ${money(v.min_subtotal)}` : ''}
                    {v.max_per_user ? ` · ${v.max_per_user}× per pembeli` : ''}</small>
                  <small>{v.claim_page ? `QR dibuka ${(v.scan_count ?? 0).toLocaleString('id-ID')}× · ` : ''}Dipakai {u?.n ?? 0}{v.max_uses ? ` / ${v.max_uses}` : ''} pesanan{u?.value ? ` · nilai ${money(u.value)}` : ''}{v.starts_at ? ` · mulai ${fmtDate(v.starts_at)}` : ''}{v.ends_at ? ` · sampai ${fmtDate(v.ends_at)}` : ''}{v.note ? ` · ${v.note}` : ''}</small>
                </span>
                <span className="mini">
                  {v.claim_page && <button type="button" aria-label="QR & statistik klaim" title="QR & statistik klaim" aria-expanded={qrOpen === v.id} className={qrOpen === v.id ? 'on' : ''} onClick={() => setQrOpen(qrOpen === v.id ? null : v.id)}><QrCode size={15} /></button>}
                  <button type="button" aria-label={v.is_active ? 'Nonaktifkan' : 'Aktifkan'} title={v.is_active ? 'Nonaktifkan' : 'Aktifkan'} onClick={() => toggle(v)}><Power size={15} /></button>
                  <button type="button" aria-label="Ubah" title="Ubah" onClick={() => { edit(v); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Pencil size={15} /></button>
                  <button type="button" className="danger" aria-label="Hapus" title="Hapus" onClick={() => remove(v)}><Trash2 size={14} /></button>
                </span>
                {v.claim_page && qrOpen === v.id && (() => {
                  const t = claimTitle(v.claim_title ?? '', v.kind, v.percent, productName(v.product_id));
                  return <ClaimQr code={v.code} siteLink={claimUrl(v.code)} waLink={waNumber.replace(/\D/g, '') ? waUrl(waNumber, claimWaText(v.code, t, v.claim_wa_text ?? '', v.min_subtotal)) : null}
                    scans={v.scan_count ?? 0} used={u?.n ?? 0} value={u?.value ?? 0} notify={notify} money={money} />;
                })()}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
