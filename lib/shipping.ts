/**
 * Ongkos kirim otomatis — bagian yang aman dipakai di browser MAUPUN server (tanpa rahasia).
 *
 * Berat: setiap produk (pcs) dihitung 30 gram. Total berat dibulatkan ke atas per kg (minimal 1 kg),
 * sama seperti cara kurir menghitung.
 *
 * Ada dua sumber tarif:
 *  1. Tarif kurir LANGSUNG (JNE, J&T, SiCepat, dst) lewat API RajaOngkir/Komerce — aktif kalau
 *     RAJAONGKIR_API_KEY + RAJAONGKIR_ORIGIN_ID diisi di server (lihat lib/shipping-server.ts).
 *  2. Tabel tarif per provinsi di bawah (dari gudang Jakarta/Tangerang). Dipakai kalau API belum
 *     dipasang atau sedang gangguan. Angkanya bisa disesuaikan pemilik toko kapan saja.
 *
 * Total ongkir yang ditagihkan SELALU dihitung ulang di server saat pesanan dibuat (app/api/checkout),
 * angka dari browser tidak pernah dipercaya.
 */

/** Berat satu produk (gram). */
export const WEIGHT_PER_PCS_GRAMS = 30;

export const weightGrams = (pcs: number) => Math.max(0, Math.round(pcs)) * WEIGHT_PER_PCS_GRAMS;
/** Berat yang ditagih kurir (kg, dibulatkan ke atas, minimal 1). */
export const billableKg = (grams: number) => Math.max(1, Math.ceil(grams / 1000));

export function fmtWeight(grams: number) {
  if (grams < 1000) return `${grams.toLocaleString('id-ID')} gram`;
  return `${(grams / 1000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} kg`;
}

export type ShipOption = {
  /** id unik layanan, mis. "jne:REG" atau "tabel:reguler" */
  id: string;
  courier: string;   // "JNE", "J&T", "Reguler"
  service: string;   // "REG", "Ekonomi", "Kargo"
  label: string;     // teks lengkap untuk ditampilkan
  cost: number;      // rupiah
  etd: string;       // "2-3 hari"
};

export type ShipQuote = {
  source: 'live' | 'table';
  grams: number;
  kg: number;
  options: ShipOption[];
};

/** Pilihan tujuan yang disimpan di browser + dikirim ke server saat checkout. */
export type ShipDestination = { province: string; id?: string; label?: string };

/**
 * Tabel yang SAMA ada di supabase/shipping.sql (database menghitung ongkir pesanan dari sana): ubah keduanya bersamaan.
 * Tarif reguler per kg dari Jakarta/Tangerang (perkiraan rata-rata kurir reguler) dan estimasi lama kirim.
 * Ubah angka di sini bila tarif kurir langganan berbeda.
 */
export const PROVINCE_RATES: Record<string, { perKg: number; etd: [number, number] }> = {
  'DKI Jakarta': { perKg: 10000, etd: [1, 2] },
  'Banten': { perKg: 11000, etd: [1, 2] },
  'Jawa Barat': { perKg: 13000, etd: [1, 3] },
  'Jawa Tengah': { perKg: 18000, etd: [2, 3] },
  'DI Yogyakarta': { perKg: 18000, etd: [2, 3] },
  'Jawa Timur': { perKg: 21000, etd: [2, 4] },
  'Bali': { perKg: 27000, etd: [2, 4] },
  'Lampung': { perKg: 19000, etd: [2, 3] },
  'Sumatera Selatan': { perKg: 24000, etd: [2, 4] },
  'Bengkulu': { perKg: 28000, etd: [3, 5] },
  'Jambi': { perKg: 26000, etd: [3, 4] },
  'Kepulauan Bangka Belitung': { perKg: 28000, etd: [3, 4] },
  'Riau': { perKg: 28000, etd: [3, 4] },
  'Kepulauan Riau': { perKg: 32000, etd: [3, 5] },
  'Sumatera Barat': { perKg: 29000, etd: [3, 4] },
  'Sumatera Utara': { perKg: 31000, etd: [3, 5] },
  'Aceh': { perKg: 38000, etd: [4, 6] },
  'Kalimantan Barat': { perKg: 33000, etd: [3, 5] },
  'Kalimantan Tengah': { perKg: 38000, etd: [4, 6] },
  'Kalimantan Selatan': { perKg: 33000, etd: [3, 5] },
  'Kalimantan Timur': { perKg: 38000, etd: [3, 5] },
  'Kalimantan Utara': { perKg: 50000, etd: [4, 7] },
  'Nusa Tenggara Barat': { perKg: 34000, etd: [3, 5] },
  'Nusa Tenggara Timur': { perKg: 48000, etd: [4, 7] },
  'Sulawesi Selatan': { perKg: 38000, etd: [3, 5] },
  'Sulawesi Barat': { perKg: 46000, etd: [4, 6] },
  'Sulawesi Tenggara': { perKg: 47000, etd: [4, 6] },
  'Sulawesi Tengah': { perKg: 48000, etd: [4, 7] },
  'Gorontalo': { perKg: 52000, etd: [4, 7] },
  'Sulawesi Utara': { perKg: 50000, etd: [4, 6] },
  'Maluku': { perKg: 62000, etd: [5, 8] },
  'Maluku Utara': { perKg: 64000, etd: [5, 8] },
  'Papua Barat': { perKg: 80000, etd: [5, 9] },
  'Papua Barat Daya': { perKg: 80000, etd: [5, 9] },
  'Papua': { perKg: 85000, etd: [5, 9] },
  'Papua Tengah': { perKg: 95000, etd: [6, 10] },
  'Papua Selatan': { perKg: 95000, etd: [6, 10] },
  'Papua Pegunungan': { perKg: 120000, etd: [7, 12] },
};
export const PROVINCES = Object.keys(PROVINCE_RATES);

/** Cocokkan nama provinsi dari API kurir (huruf besar, singkatan) ke tabel di atas. */
export function matchProvince(name: string | undefined | null): string | null {
  if (!name) return null;
  const n = name.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  const alias: Record<string, string> = { 'dki jakarta': 'DKI Jakarta', 'jakarta': 'DKI Jakarta', 'di yogyakarta': 'DI Yogyakarta', 'yogyakarta': 'DI Yogyakarta', 'daerah istimewa yogyakarta': 'DI Yogyakarta', 'nanggroe aceh darussalam': 'Aceh', 'nanggroe aceh darussalam nad': 'Aceh', 'bangka belitung': 'Kepulauan Bangka Belitung', 'ntb': 'Nusa Tenggara Barat', 'ntt': 'Nusa Tenggara Timur' };
  if (alias[n]) return alias[n];
  return PROVINCES.find(p => p.toLowerCase() === n) ?? PROVINCES.find(p => n.includes(p.toLowerCase())) ?? null;
}

/** Bulatkan ke atas kelipatan Rp 500. Pakai pecahan bulat (num/den) supaya hasilnya sama persis dengan supabase/shipping.sql. */
const roundUp500 = (num: number, den = 1) => Math.ceil(num / (den * 500)) * 500;
const etdText = ([a, b]: [number, number]) => (a === b ? `${a} hari` : `${a}-${b} hari`);

/** Kargo hanya ditawarkan mulai berat ini (kg). */
const CARGO_MIN_KG = 10;

/** Hitung ongkir dari tabel provinsi. Selalu menghasilkan minimal satu pilihan untuk provinsi yang dikenal. */
export function tableQuote(province: string, pcs: number): ShipQuote | null {
  const rate = PROVINCE_RATES[province];
  const grams = weightGrams(pcs);
  const kg = billableKg(grams);
  if (!rate) return null;
  const options: ShipOption[] = [
    { id: 'tabel:reguler', courier: 'Reguler', service: 'REG', label: 'Kurir reguler (JNE/J&T/SiCepat)', cost: roundUp500(rate.perKg * kg), etd: etdText(rate.etd) },
    { id: 'tabel:ekonomi', courier: 'Ekonomi', service: 'ECO', label: 'Kurir ekonomi', cost: roundUp500(rate.perKg * 4 * kg, 5), etd: etdText([rate.etd[0] + 1, rate.etd[1] + 2]) },
  ];
  if (kg >= CARGO_MIN_KG) {
    options.push({ id: 'tabel:kargo', courier: 'Kargo', service: 'CARGO', label: 'Kargo darat/laut (hemat untuk order besar)', cost: roundUp500(rate.perKg * kg, 2), etd: etdText([rate.etd[0] + 2, rate.etd[1] + 4]) });
  }
  options.sort((a, b) => a.cost - b.cost);
  return { source: 'table', grams, kg, options };
}

/* ---------- Pengaturan pengiriman dari admin (kolom site_settings.shipping_settings, supabase/shipping-settings.sql) ---------- */

/** Kurir yang bisa dimatikan admin. `code` = awalan id layanan dari API kurir (mis. "jne:REG"). */
export const COURIERS: { code: string; label: string }[] = [
  { code: 'jne', label: 'JNE' },
  { code: 'jnt', label: 'J&T' },
  { code: 'sicepat', label: 'SiCepat' },
  { code: 'anteraja', label: 'AnterAja' },
  { code: 'pos', label: 'POS Indonesia' },
  { code: 'tiki', label: 'TIKI' },
];

export type ShipSettings = {
  /** Kode kurir yang dimatikan (tidak ditawarkan ke pembeli). */
  disabled: string[];
  /** Ambil sendiri di gudang/toko, ongkir Rp 0. */
  pickup: { enabled: boolean; address: string; note: string };
};
export const DEFAULT_SHIP_SETTINGS: ShipSettings = { disabled: [], pickup: { enabled: false, address: '', note: '' } };

export function normalizeShipSettings(raw: unknown): ShipSettings {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const p = (o.pickup && typeof o.pickup === 'object' ? o.pickup : {}) as Record<string, unknown>;
  const codes = new Set(COURIERS.map(x => x.code));
  return {
    disabled: Array.isArray(o.disabled) ? [...new Set(o.disabled.filter((x): x is string => typeof x === 'string' && codes.has(x)))] : [],
    pickup: {
      enabled: p.enabled === true,
      address: typeof p.address === 'string' ? p.address.trim().slice(0, 200) : '',
      note: typeof p.note === 'string' ? p.note.trim().slice(0, 200) : '',
    },
  };
}

export const PICKUP_ID = 'pickup';
export const PICKUP_COURIER = 'Ambil di tempat';
export const isPickup = (o: { id?: string } | null | undefined) => o?.id === PICKUP_ID;

/** Pilihan "Ambil di tempat" (ongkir Rp 0). */
export const pickupOption = (s: ShipSettings): ShipOption => ({
  id: PICKUP_ID, courier: PICKUP_COURIER, service: '',
  label: s.pickup.address ? `Ambil sendiri di ${s.pickup.address}` : 'Ambil sendiri di gudang kami',
  cost: 0, etd: s.pickup.note || 'Diambil setelah pesanan siap',
});

/** Buang layanan dari kurir yang dimatikan admin (tarif tabel perkiraan tidak terpengaruh). */
export function filterCouriers(options: ShipOption[], s: ShipSettings): ShipOption[] {
  if (!s.disabled.length) return options;
  return options.filter(o => !s.disabled.includes(o.id.split(':')[0]));
}

/** Teks kurir yang disimpan di kolom pesanan. */
export const optionCourierText = (o: ShipOption) => (isPickup(o) ? PICKUP_COURIER : `${o.courier} ${o.service}`.trim().slice(0, 60));

/* ---------- Simpan pilihan pengiriman di browser (keranjang → checkout) ---------- */
const SHIP_KEY = 'tje_ship_v1';
export type SavedShip = { dest: ShipDestination | null; option: string | null };
export function loadShip(): SavedShip {
  try {
    const v = JSON.parse(localStorage.getItem(SHIP_KEY) || 'null') as SavedShip | null;
    if (v && typeof v === 'object') return { dest: v.dest && typeof v.dest.province === 'string' ? v.dest : null, option: typeof v.option === 'string' ? v.option : null };
  } catch { /* storage diblokir */ }
  return { dest: null, option: null };
}
export function saveShip(v: SavedShip) {
  try { localStorage.setItem(SHIP_KEY, JSON.stringify(v)); } catch { /* storage diblokir */ }
}
