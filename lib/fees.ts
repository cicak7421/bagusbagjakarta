/**
 * Biaya layanan pembayaran online (DOKU), dibebankan ke pembeli.
 * Tujuannya: toko tetap menerima PENUH total pesanan (harga barang + ongkir), tidak terpotong biaya payment gateway.
 *
 *   QRIS          : MDR 0,7% + PPN 11% dari MDR = 0,777% dari nominal yang DIBAYAR.
 *                   Karena dipotong dari nominal bayar (bukan dari harga jual), nominal "dinaikkan":
 *                   bayar = total ÷ (1 − 0,00777), dibulatkan ke atas, lalu dicek ulang dengan pembulatan terburuk.
 *                   Contoh: total Rp 100.000 → bayar Rp 100.784 → dipotong Rp 784 → toko terima Rp 100.000.
 *   Virtual Account: + Rp 4.000 per transaksi.
 *   Minimarket     : + Rp 5.000 per transaksi (Indomaret, Alfamart/Alfamidi).
 *
 * File ini dipakai di server (nominal tagihan & verifikasi) dan di browser (tampilan), jadi angkanya selalu sama.
 */
export type PayChannel = 'qris' | 'va' | 'retail';

export const QRIS_MDR = 0.007;
export const QRIS_PPN = 0.11;
export const QRIS_MAX = 10_000_000;
export const VA_FEE = 4000;
export const RETAIL_FEE = 5000;

/** Biaya yang benar-benar dipotong DOKU dari nominal QRIS `paid` (dibulatkan ke atas = kasus terburuk bagi toko). */
const qrisCut = (paid: number) => { const mdr = Math.ceil(paid * QRIS_MDR); return mdr + Math.ceil(mdr * QRIS_PPN); };

/** Biaya layanan untuk total pesanan `base` (rupiah bulat). */
export function serviceFee(channel: PayChannel, base: number): number {
  const n = Math.max(0, Math.round(base));
  if (channel === 'va') return VA_FEE;
  if (channel === 'retail') return RETAIL_FEE;
  if (n === 0) return 0;
  let paid = Math.ceil(n / (1 - QRIS_MDR * (1 + QRIS_PPN)));
  while (paid - qrisCut(paid) < n) paid++;
  return paid - n;
}

export const amountToPay = (channel: PayChannel, base: number) => Math.round(base) + serviceFee(channel, base);

export const PAY_CHANNELS: {
  id: PayChannel; code: 'Q' | 'V' | 'M'; label: string; desc: string; feeLabel: string; types: string[];
}[] = [
  { id: 'va', code: 'V', label: 'Virtual Account bank', desc: 'BNI, BRI, BSI, CIMB, Permata, Danamon, BTN, BJB, dan lainnya', feeLabel: 'Rp 4.000', types: [
    'VIRTUAL_ACCOUNT_BNI', 'VIRTUAL_ACCOUNT_BRI', 'VIRTUAL_ACCOUNT_BANK_SYARIAH_MANDIRI', 'VIRTUAL_ACCOUNT_BANK_CIMB', 'VIRTUAL_ACCOUNT_BANK_PERMATA',
    'VIRTUAL_ACCOUNT_BANK_DANAMON', 'VIRTUAL_ACCOUNT_BTN', 'VIRTUAL_ACCOUNT_BJB', 'VIRTUAL_ACCOUNT_BNC', 'VIRTUAL_ACCOUNT_BSS', 'VIRTUAL_ACCOUNT_Sinarmas', 'VIRTUAL_ACCOUNT_DOKU',
  ] },
  { id: 'qris', code: 'Q', label: 'QRIS', desc: 'Scan dari aplikasi e-wallet atau m-banking apa pun', feeLabel: '0,7% + PPN 11%', types: ['QRIS'] },
  { id: 'retail', code: 'M', label: 'Bayar di minimarket', desc: 'Indomaret, Alfamart, Alfamidi', feeLabel: 'Rp 5.000', types: ['ONLINE_TO_OFFLINE_INDOMARET', 'ONLINE_TO_OFFLINE_ALFA'] },
];

export const isPayChannel = (s: unknown): s is PayChannel => s === 'qris' || s === 'va' || s === 'retail';
export const channelInfo = (c: PayChannel) => PAY_CHANNELS.find(x => x.id === c)!;

/** Nomor tagihan menyimpan metode bayar di huruf terakhirnya, mis. BB-123456-ABC123-2V. */
export function channelFromRef(ref: string | null | undefined): PayChannel | null {
  const m = ref?.match(/-\d+([QVM])$/);
  return m ? PAY_CHANNELS.find(x => x.code === m[1])!.id : null;
}

/** Nominal yang seharusnya dibayar untuk tagihan `ref` (dipakai untuk mencocokkan notifikasi pembayaran). */
export function expectedPaid(ref: string | null | undefined, total: number) {
  const c = channelFromRef(ref);
  return c ? amountToPay(c, total) : Math.round(total);
}

/**
 * Biaya Fintar (gateway kedua, lib/fintar.ts), juga dibebankan ke pembeli (fee_bearer "customer").
 * Nominal akhirnya DIHITUNG FINTAR (toko selalu menerima "net" = total pesanan); angka di sini hanya untuk tampilan.
 *   QRIS: 0,7% dari nominal bayar + Rp 250 (nominal bayar di atas Rp 250.000: + Rp 700). Dicek ke API sandbox 19 Des 2026.
 *   Virtual Account: + Rp 5.000 sampai nominal bayar Rp 1.000.000; di atasnya 1% dari seluruh nominal bayar.
 *   (Tabel biaya Fintar per 19 Des 2026.) Maksimal per transaksi QRIS & VA: Rp 10.000.000.
 */
export type FintarMethod = 'fintar_qris' | 'fintar_va';
export const FINTAR_QRIS_PCT = 0.007;
export const FINTAR_QRIS_FLAT = 250;
export const FINTAR_QRIS_FLAT_BIG = 700;
export const FINTAR_QRIS_BIG_FROM = 250_000;
export const FINTAR_VA_FEE = 5000;
export const FINTAR_VA_MIN = 10_000;
export const FINTAR_VA_BIG_FROM = 1_000_000;
export const FINTAR_VA_BIG_PCT = 0.01;
export const FINTAR_MAX = 10_000_000;
/** Di atas nominal ini Fintar mewajibkan tanggal pengiriman (delivery_date) yang ditampilkan ke pembeli sebelum bayar. */
export const FINTAR_DELIVERY_FROM = 1_000_000;
/** Janji pengiriman / siap diambil untuk pembayaran besar: hari ini + N hari (WIB). */
export const FINTAR_DELIVERY_DAYS = 3;

export const FINTAR_CHANNELS: { id: FintarMethod; code: 'Q' | 'V'; label: string; desc: string; feeLabel: string; methods: string[] }[] = [
  { id: 'fintar_qris', code: 'Q', label: 'QRIS', desc: 'Scan dari aplikasi e-wallet atau m-banking apa pun', feeLabel: '0,7% + Rp 250/700', methods: ['qris'] },
  { id: 'fintar_va', code: 'V', label: 'Virtual Account bank', desc: 'BRI, BNI, Mandiri, Permata, CIMB Niaga, Maybank', feeLabel: 'Rp 5.000 / 1%', methods: ['va_bri', 'va_bni', 'va_mandiri', 'va_permata', 'va_cimb', 'va_maybank'] },
];

export const isFintarMethod = (s: unknown): s is FintarMethod => s === 'fintar_qris' || s === 'fintar_va';
export const fintarInfo = (m: FintarMethod) => FINTAR_CHANNELS.find(x => x.id === m)!;

export function fintarFee(m: FintarMethod, base: number): number {
  const n = Math.max(0, Math.round(base));
  if (m === 'fintar_va') {
    if (n + FINTAR_VA_FEE <= FINTAR_VA_BIG_FROM) return FINTAR_VA_FEE;
    let p = Math.max(FINTAR_VA_BIG_FROM + 1, Math.ceil(n / (1 - FINTAR_VA_BIG_PCT)) - 2);
    while (p - Math.ceil(p * FINTAR_VA_BIG_PCT) < n) p++;
    return p - n;
  }
  if (n === 0) return 0;
  let paid = Math.ceil((n + FINTAR_QRIS_FLAT) / (1 - FINTAR_QRIS_PCT));
  const cut = (p: number) => Math.ceil(p * FINTAR_QRIS_PCT) + (p > FINTAR_QRIS_BIG_FROM ? FINTAR_QRIS_FLAT_BIG : FINTAR_QRIS_FLAT);
  if (paid > FINTAR_QRIS_BIG_FROM) paid = Math.max(FINTAR_QRIS_BIG_FROM + 1, Math.ceil((n + FINTAR_QRIS_FLAT_BIG) / (1 - FINTAR_QRIS_PCT)) - 2);
  while (paid - cut(paid) < n) paid++;
  return paid - n;
}

/** Nomor tagihan Fintar: ...-<percobaan>F<Q|V>, mis. BB-123456-ABC123-3FQ. */
export function fintarFromRef(ref: string | null | undefined): FintarMethod | null {
  const m = ref?.match(/-\d+F([QV])$/);
  return m ? FINTAR_CHANNELS.find(x => x.code === m[1])!.id : null;
}

/** Tanggal pengiriman yang dijanjikan (YYYY-MM-DD, WIB) untuk pembayaran Fintar di atas FINTAR_DELIVERY_FROM. */
export function fintarDeliveryDate(now = new Date()) {
  const wib = new Date(now.getTime() + 7 * 3600_000 + FINTAR_DELIVERY_DAYS * 86_400_000);
  return wib.toISOString().slice(0, 10);
}
export const fintarNeedsDelivery = (amount: number) => amount > FINTAR_DELIVERY_FROM - 20_000; // margin: nominal akhir dihitung Fintar

/** Bank Virtual Account Fintar (kode metode API → nama bank). */
export const FINTAR_BANKS: { code: string; label: string }[] = [
  { code: 'va_bri', label: 'BRI' }, { code: 'va_bni', label: 'BNI' }, { code: 'va_mandiri', label: 'Mandiri' },
  { code: 'va_permata', label: 'Permata' }, { code: 'va_cimb', label: 'CIMB Niaga' }, { code: 'va_maybank', label: 'Maybank' },
];
export const isFintarBank = (s: unknown): s is string => typeof s === 'string' && FINTAR_BANKS.some(b => b.code === s);

/**
 * Tagihan Fintar yang ditampilkan LANGSUNG di halaman pesanan kita (tanpa halaman bayar Fintar):
 * QRIS → string QR untuk digambar; VA → nomor Virtual Account. Disimpan sebagai JSON di orders.payment_qr_string.
 */
export type FintarBill = { method: FintarMethod; type: 'qr' | 'va'; qr?: string; bank?: string; bankCode?: string; code?: string; amount: number };
export function parseFintarBill(s: string | null | undefined): FintarBill | null {
  if (!s || s[0] !== '{') return null;
  try {
    const b = JSON.parse(s) as FintarBill;
    return isFintarMethod(b.method) && (b.type === 'qr' ? !!b.qr : !!b.code) && b.amount > 0 ? b : null;
  } catch { return null; }
}
