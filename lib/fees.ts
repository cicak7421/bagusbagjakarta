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
