import { BRAND, siteUrl } from '@/lib/site';
import { money } from '@/lib/format';

/** Teks halaman klaim QR, dipakai bersama oleh halaman /klaim dan Admin → Voucher (QR). */
export const claimTitle = (title: string, kind: string, percent: number, itemName?: string | null) =>
  title.trim() || (kind === 'free_item' ? `FREE ${itemName || 'hadiah'}` : `Diskon ${percent.toLocaleString('id-ID')}%`);

export const claimWaText = (code: string, title: string, waText: string, min: number) =>
  waText.trim() || `Halo ${BRAND}, saya mau klaim ${title} (kode ${code}).${min > 0 ? ` Minimal belanja ${money(min)}.` : ''}`;

export const claimUrl = (code: string) => `${siteUrl}/klaim/${encodeURIComponent(code)}`;
export const waUrl = (number: string, text: string) => `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
