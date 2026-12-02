/**
 * Mass Update produk (seperti Shopee): template Excel → diedit → diupload lagi.
 * Satu baris per produk, ditambah satu baris per pilihan ukuran (stok & harga per ukuran).
 * Baris dengan "ID produk" kosong = produk baru.
 */
import type { Product, VariantOption } from '@/lib/types';
import type { Cell, SheetSpec } from '@/lib/xlsx';

export const MU_SHEET = 'Produk';
export const MU_CATEGORIES: Product['category'][] = ['Spunbond', 'Paperbag', 'Coolerbag'];

export const MU_DELTA = 'Tambah / kurangi';
export const MU_COLS = ['ID produk', 'Varian ukuran', 'SKU', 'Nama produk', 'Kategori', 'Ukuran', 'Harga/pcs', 'Stok', 'Minimal order', 'Tampil (Ya/Tidak)', 'Urutan'] as const;
const C = { id: 0, variant: 1, sku: 2, name: 3, cat: 4, size: 5, price: 6, stock: 7, moq: 8, active: 9, sort: 10 };

export type MuKind = 'full' | 'stock';
export type MuFilter = { category: 'all' | Product['category']; status: 'all' | 'active' | 'hidden' | 'out'; kind?: MuKind };
export const MU_KIND_LABEL: Record<MuKind, string> = { full: 'Lengkap (harga, stok, dll.)', stock: 'Stok saja' };
export const MU_STATUS_LABEL: Record<MuFilter['status'], string> = { all: 'Semua', active: 'Tampil', hidden: 'Disembunyikan', out: 'Stok habis' };

const sizeStockList = (p: Product) => (p.sizes ?? []).filter(s => typeof s.stock_qty === 'number');
export const muTotalStock = (p: Product) => { const s = sizeStockList(p); return s.length ? s.reduce((n, x) => n + (x.stock_qty ?? 0), 0) : p.stock_qty; };

export function filterProducts(products: Product[], f: MuFilter) {
  return products.filter(p => {
    if (f.category !== 'all' && p.category !== f.category) return false;
    if (f.status === 'active' && !p.is_active) return false;
    if (f.status === 'hidden' && p.is_active) return false;
    if (f.status === 'out' && muTotalStock(p) > 0) return false;
    return true;
  });
}

/** Sheet template untuk produk-produk yang dipilih. */
export function templateSheets(products: Product[], kind: MuKind = 'full'): SheetSpec[] {
  if (kind === 'stock') return stockSheets(products);
  const rows: Cell[][] = [[...MU_COLS]];
  for (const p of products) {
    rows.push([p.id, '', p.sku ?? '', p.name, p.category, p.size, Number(p.price) || 0, p.stock_qty, p.min_order, p.is_active ? 'Ya' : 'Tidak', p.sort_order]);
    for (const s of p.sizes ?? []) {
      rows.push([p.id, s.name, '', p.name, '', '', typeof s.price === 'number' && s.price > 0 ? s.price : '', typeof s.stock_qty === 'number' ? s.stock_qty : '', '', '', '']);
    }
  }
  return [
    { name: MU_SHEET, rows, header: true, grey: [C.id, C.variant], widths: [38, 18, 10, 34, 12, 20, 12, 10, 13, 16, 9] },
    {
      name: 'Petunjuk', widths: [110], rows: [
        ['CARA PAKAI MASS UPDATE PRODUK'],
        [''],
        ['1. Ubah data di sheet "Produk" lalu simpan file (tetap format .xlsx). Upload lagi di Admin → Produk & Stok → Mass update → Upload.'],
        ['2. Kolom abu-abu (ID produk & Varian ukuran) JANGAN diubah. Itu penanda produknya.'],
        ['3. Harga/pcs, Stok, Minimal order, Urutan: isi angka saja (boleh "2.720" atau "Rp 2.720").'],
        ['4. Kategori: Spunbond, Paperbag, atau Coolerbag. Tampil: Ya atau Tidak.'],
        ['5. Baris dengan "Varian ukuran" terisi = stok & harga khusus ukuran itu. Yang dibaca hanya Harga/pcs dan Stok.'],
        ['   Harga ukuran kosong = ikut harga produk. Stok ukuran kosong = ikut stok produk.'],
        ['6. Tambah produk baru: isi baris baru dengan ID produk KOSONG, lalu isi minimal Nama produk dan Kategori.'],
        ['   Foto, deskripsi, warna & motif ditambahkan lewat tombol Edit di admin.'],
        ['7. Menghapus baris dari file TIDAK menghapus produk. Produk yang tidak ada di file tidak diubah.'],
        ['8. Sel yang dikosongkan pada baris produk = tidak diubah (kecuali Varian ukuran: kosong = ikut produk).'],
        ['9. Sebelum disimpan, admin menampilkan pratinjau perubahan & error. Baris yang error dilewati.'],
      ],
    },
  ];
}

/**
 * Template "Stok saja": cuma kolom Stok & Tambah / kurangi yang dibaca (SKU/Nama hanya info, judulnya sengaja beda supaya tidak ikut terbaca).
 * Kolom tambah/kurangi terpisah karena Excel membuang tanda "+" kalau diketik di sel angka.
 */
function stockSheets(products: Product[]): SheetSpec[] {
  const rows: Cell[][] = [['ID produk', 'Varian ukuran', 'SKU (info)', 'Nama produk (info)', 'Stok', MU_DELTA]];
  for (const p of products) {
    const per = (p.sizes ?? []).length > 0;
    rows.push([p.id, '', p.sku ?? '', per ? `${p.name} (stok utama; total per ukuran ${muTotalStock(p)})` : p.name, p.stock_qty, '']);
    for (const s of p.sizes ?? []) {
      const cur = typeof s.stock_qty === 'number' ? s.stock_qty : '';
      rows.push([p.id, s.name, '', `${p.name} · ${s.name}${cur === '' ? ' (ikut stok utama)' : ''}`, cur, '']);
    }
  }
  return [
    { name: MU_SHEET, rows, header: true, grey: [0, 1, 2, 3], widths: [38, 16, 10, 48, 10, 18] },
    {
      name: 'Petunjuk', widths: [110], rows: [
        ['MASS UPDATE STOK'],
        [''],
        ['1. Kolom abu-abu hanya info dan tidak dibaca. Yang dibaca hanya "Stok" dan "Tambah / kurangi".'],
        ['2. Mau GANTI stok: ubah angka di kolom "Stok", mis. 500.'],
        ['3. Mau TAMBAH stok (barang masuk): isi kolom "Tambah / kurangi" dengan angka, mis. 200.'],
        ['   Mau KURANGI stok: isi dengan minus, mis. -50. Stok akhir = Stok + Tambah / kurangi.'],
        ['4. Baris dengan "Varian ukuran" = stok ukuran itu. Stok ukuran kosong = ikut stok utama produk.'],
        ['5. Upload lagi di Admin → Produk & Stok → Mass update → Upload. Kamu akan lihat pratinjau sebelum disimpan.'],
      ],
    },
  ];
}

// ---------- parsing ----------
/** Stok: "500" = ganti, "+200" / "-50" = tambah/kurangi dari `current`. null = kosong, NaN = tidak valid. */
function parseStock(raw: string, current: number): number | null {
  const s = raw.trim().replace(/\s+/g, '');
  const m = /^([+-])(.+)$/.exec(s);
  if (!m) return parseNum(s);
  const n = parseNum(m[2]);
  if (n === null || Number.isNaN(n)) return NaN;
  return m[1] === '+' ? current + n : current - n;
}
/** "Rp 2.720" / "2.720" / "2720" / "2720,5" / "2,720.50" → angka. null = kosong, NaN = tidak valid. */
export function parseNum(raw: string): number | null {
  let s = raw.trim().replace(/^rp\.?/i, '').replace(/\s+/g, '');
  if (!s) return null;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
  else if (/^-?\d+,\d+$/.test(s)) s = s.replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}
function parseBool(raw: string): boolean | null | 'bad' {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  if (['ya', 'y', 'yes', 'true', '1', 'tampil', 'aktif'].includes(s)) return true;
  if (['tidak', 't', 'no', 'n', 'false', '0', 'sembunyi', 'disembunyikan', 'nonaktif'].includes(s)) return false;
  return 'bad';
}
const normCat = (raw: string) => MU_CATEGORIES.find(c => c.toLowerCase() === raw.trim().toLowerCase());

export type MuChange = { field: string; from: string; to: string };
export type MuItem = { row: number; id: string; name: string; isNew: boolean; changes: MuChange[]; product: Product };
export type MuError = { row: number; name: string; message: string };
export type MuPlan = { items: MuItem[]; errors: MuError[]; totalRows: number; unchanged: number };

const FIELD: Record<string, string> = { sku: 'SKU', name: 'Nama', category: 'Kategori', size: 'Ukuran', price: 'Harga', stock_qty: 'Stok', min_order: 'Min. order', is_active: 'Tampil', sort_order: 'Urutan' };
const show = (v: unknown) => (v === null || v === undefined || v === '' ? '(kosong)' : typeof v === 'boolean' ? (v ? 'Ya' : 'Tidak') : String(v));

/** Cari baris header (kolom "ID produk") dan peta nama kolom → index, supaya urutan kolom yang digeser tetap terbaca. */
function headerMap(rows: string[][]) {
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const r = (rows[i] ?? []).map(x => (x ?? '').trim().toLowerCase());
    if (r.includes('id produk')) {
      const idx: Record<keyof typeof C, number> = { ...C };
      (Object.keys(C) as (keyof typeof C)[]).forEach(k => { const at = r.indexOf(MU_COLS[C[k]].toLowerCase()); idx[k] = at; });
      return { start: i + 1, idx, delta: r.indexOf(MU_DELTA.toLowerCase()) };
    }
  }
  return null;
}

/** Bandingkan isi file dengan produk sekarang → rencana perubahan + daftar error. Tidak menyentuh database. */
export function planUpdate(rows: string[][], products: Product[], newId: () => string = () => crypto.randomUUID()): MuPlan {
  const hm = headerMap(rows);
  if (!hm) throw new Error('Kolom "ID produk" tidak ditemukan. Pakai template yang didownload dari menu Mass update.');
  const { start, idx, delta } = hm;
  /** Stok akhir = kolom Stok (atau stok sekarang kalau kosong) + kolom Tambah / kurangi. null = tidak diubah. */
  const stockOf = (r: string[], current: number) => {
    const base = parseStock(get(r, 'stock'), current);
    const d = delta >= 0 ? parseNum((r[delta] ?? '').trim()) : null;
    if (d === null) return base;
    if (Number.isNaN(d) || (base !== null && Number.isNaN(base))) return NaN;
    return (base ?? current) + d;
  };
  const get = (r: string[], k: keyof typeof C) => (idx[k] >= 0 ? (r[idx[k]] ?? '').trim() : '');
  const byId = new Map(products.map(p => [p.id, p]));
  const errors: MuError[] = [];
  const working = new Map<string, { row: number; p: Product; isNew: boolean }>();
  const seenMain = new Set<string>();
  let totalRows = 0;

  for (let i = start; i < rows.length; i++) {
    const r = rows[i] ?? [];
    if (!r.some(x => (x ?? '').trim())) continue;
    totalRows++;
    const rowNo = i + 1;
    const id = get(r, 'id'), variant = get(r, 'variant'), nameCell = get(r, 'name');
    const err = (message: string, name = nameCell) => errors.push({ row: rowNo, name: name || '-', message });

    // --- baris ukuran ---
    if (variant) {
      if (!id) { err('Baris ukuran harus punya ID produk.'); continue; }
      const base = working.get(id) ?? (byId.has(id) ? { row: rowNo, p: structuredClone(byId.get(id)!), isNew: false } : null);
      if (!base) { err('ID produk tidak dikenal.'); continue; }
      working.set(id, base);
      const sizes = base.p.sizes ?? [];
      const si = sizes.findIndex(s => s.name.trim().toLowerCase() === variant.toLowerCase());
      if (si < 0) { err(`Ukuran "${variant}" tidak ada di produk ini. Tambah ukuran baru lewat tombol Edit.`, base.p.name); continue; }
      const price = parseNum(get(r, 'price')), stock = stockOf(r, sizes[si].stock_qty ?? base.p.stock_qty);
      if (Number.isNaN(price) || (price !== null && price < 0)) { err(`Harga ukuran "${variant}" tidak valid.`, base.p.name); continue; }
      if (Number.isNaN(stock) || (stock !== null && stock < 0)) { err(stock !== null && stock < 0 ? `Stok ukuran "${variant}" jadi minus (${stock}).` : `Stok ukuran "${variant}" tidak valid.`, base.p.name); continue; }
      // Template "Stok saja" tidak punya kolom harga → harga ukuran tidak disentuh
      const nextPrice = idx.price < 0 ? sizes[si].price : price ? Math.round(price) : null;
      const next: VariantOption = { ...sizes[si], price: nextPrice, stock_qty: stock === null ? null : Math.floor(stock) };
      base.p.sizes = sizes.map((s, j) => (j === si ? next : s));
      continue;
    }

    // --- baris produk ---
    let entry: { row: number; p: Product; isNew: boolean };
    if (id) {
      if (seenMain.has(id)) { err('ID produk muncul lebih dari sekali.'); continue; }
      const cur = byId.get(id);
      if (!cur) { err('ID produk tidak dikenal (mungkin produk sudah dihapus). Kosongkan ID untuk membuat produk baru.'); continue; }
      seenMain.add(id);
      entry = working.get(id) ?? { row: rowNo, p: structuredClone(cur), isNew: false };
    } else {
      if (!nameCell) { err('Produk baru wajib punya Nama produk.'); continue; }
      if (!get(r, 'cat')) { err('Produk baru wajib punya Kategori.'); continue; }
      entry = {
        row: rowNo, isNew: true,
        p: { id: newId(), name: '', slug: '', category: 'Spunbond', description: '', size: '', price: 0, min_order: 100, stock_qty: 0, image_url: '', is_customizable: true, is_active: true, sort_order: 0, colors: [], motifs: [], sizes: [], sku: null, images: [] },
      };
    }
    const p = entry.p;
    const bad: string[] = [];
    if (nameCell) p.name = nameCell.slice(0, 120); else if (entry.isNew) bad.push('Nama kosong');
    const cat = get(r, 'cat');
    if (cat) { const c = normCat(cat); if (c) p.category = c; else bad.push(`Kategori "${cat}" tidak dikenal (pakai ${MU_CATEGORIES.join('/')})`); }
    const sku = get(r, 'sku');
    if (idx.sku >= 0) p.sku = sku ? sku.toUpperCase().slice(0, 24) : (entry.isNew ? null : p.sku);
    const size = get(r, 'size');
    if (size) p.size = size.slice(0, 80);
    const num = (k: 'price' | 'stock' | 'moq' | 'sort', label: string, min: number, apply: (n: number) => void) => {
      const n = parseNum(get(r, k));
      if (n === null) return;
      if (Number.isNaN(n)) bad.push(`${label} bukan angka`);
      else if (n < min) bad.push(`${label} minimal ${min}`);
      else apply(n);
    };
    num('price', 'Harga', 0, n => { p.price = Math.round(n); });
    const st = stockOf(r, p.stock_qty);
    if (st !== null) {
      if (Number.isNaN(st)) bad.push('Stok bukan angka');
      else if (st < 0) bad.push(`Stok jadi minus (${st})`);
      else p.stock_qty = Math.floor(st);
    }
    num('moq', 'Minimal order', 1, n => { p.min_order = Math.floor(n); });
    num('sort', 'Urutan', -100000, n => { p.sort_order = Math.round(n); });
    const act = parseBool(get(r, 'active'));
    if (act === 'bad') bad.push('Tampil harus Ya atau Tidak'); else if (act !== null) p.is_active = act;
    if (bad.length) { err(bad.join('; '), p.name || nameCell); continue; }
    working.set(p.id, entry);
  }

  // SKU dobel (antara produk di file & produk lain yang tidak diubah)
  const skuOwner = new Map<string, string>();
  for (const p of products) if (p.sku && !working.has(p.id)) skuOwner.set(p.sku.toUpperCase(), p.id);
  const items: MuItem[] = [];
  let unchanged = 0;
  for (const { row, p, isNew } of [...working.values()].sort((a, b) => a.row - b.row)) {
    if (p.sku) {
      const k = p.sku.toUpperCase();
      const owner = skuOwner.get(k);
      if (owner && owner !== p.id) { errors.push({ row, name: p.name, message: `SKU ${p.sku} sudah dipakai produk lain.` }); continue; }
      skuOwner.set(k, p.id);
    }
    const old = byId.get(p.id);
    const changes: MuChange[] = [];
    if (isNew || !old) {
      changes.push({ field: 'Produk baru', from: '', to: `${p.name} (${p.category})` });
    } else {
      for (const k of Object.keys(FIELD) as (keyof Product)[]) {
        const a = old[k] ?? null, b = p[k] ?? null;
        if (k === 'price' ? Number(a) !== Number(b) : a !== b) changes.push({ field: FIELD[k], from: show(a), to: show(b) });
      }
      (p.sizes ?? []).forEach((s, j) => {
        const o = old.sizes?.[j];
        if (!o) return;
        if ((o.stock_qty ?? null) !== (s.stock_qty ?? null)) changes.push({ field: `Stok ${s.name}`, from: show(o.stock_qty), to: show(s.stock_qty) });
        if ((o.price || null) !== (s.price || null)) changes.push({ field: `Harga ${s.name}`, from: show(o.price || ''), to: show(s.price || '') });
      });
    }
    if (!changes.length) { unchanged++; continue; }
    items.push({ row, id: p.id, name: p.name, isNew: isNew || !old, changes, product: p });
  }
  errors.sort((a, b) => a.row - b.row);
  return { items, errors, totalRows, unchanged };
}

/** Sheet laporan hasil upload (untuk tombol download di Riwayat). */
export function reportSheets(details: { changes?: { row: number; name: string; changes: MuChange[]; isNew?: boolean }[]; errors?: MuError[] }): SheetSpec[] {
  const ch: Cell[][] = [['Baris', 'Produk', 'Kolom', 'Sebelum', 'Sesudah']];
  for (const it of details.changes ?? []) for (const c of it.changes) ch.push([it.row, it.name, c.field, c.from, c.to]);
  const er: Cell[][] = [['Baris', 'Produk', 'Error']];
  for (const e of details.errors ?? []) er.push([e.row, e.name, e.message]);
  return [
    { name: 'Perubahan', rows: ch, header: true, widths: [8, 36, 16, 22, 22] },
    { name: 'Error', rows: er, header: true, widths: [8, 36, 80] },
  ];
}
