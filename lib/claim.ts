'use client';
import { useSyncExternalStore } from 'react';

/**
 * Hadiah yang sedang diklaim lewat halaman /klaim/<KODE> (scan QR di kartu).
 * Disimpan di browser supaya keranjang bisa menampilkan progres "Tambah Rp xxx lagi"
 * dan checkout memasang kodenya otomatis. Angka final tetap dicek database saat pesanan dibuat.
 */
export type ClaimInfo = {
  code: string;
  title: string;
  min_subtotal: number;
  image_url: string;
  /** Masa berlaku (ISO) — klaim di browser ikut kedaluwarsa. */
  ends_at: string | null;
  saved_at: number;
};

const KEY = 'bb-claim-v1';
const EVT = 'bb-claim';
const MAX_AGE = 30 * 24 * 3600_000; // klaim di browser kedaluwarsa setelah 30 hari

let cacheRaw: string | null = null;
let cacheVal: ClaimInfo | null = null;

function read(): ClaimInfo | null {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { return null; }
  if (raw === cacheRaw) return cacheVal;
  cacheRaw = raw;
  cacheVal = null;
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as ClaimInfo;
    const expired = (o.ends_at && new Date(o.ends_at).getTime() < Date.now()) || Date.now() - (o.saved_at || 0) > MAX_AGE;
    if (typeof o.code === 'string' && o.code && !expired) cacheVal = { ...o, min_subtotal: Number(o.min_subtotal) || 0 };
  } catch { /* data rusak */ }
  return cacheVal;
}

export function saveClaim(c: Omit<ClaimInfo, 'saved_at'>) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...c, saved_at: Date.now() })); } catch { /* diblokir */ }
  window.dispatchEvent(new Event(EVT));
}
export function clearClaim() {
  try { localStorage.removeItem(KEY); } catch { /* diblokir */ }
  window.dispatchEvent(new Event(EVT));
}
export const getClaim = () => (typeof window === 'undefined' ? null : read());

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) cb(); };
  window.addEventListener(EVT, cb);
  window.addEventListener('storage', onStorage);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener('storage', onStorage); };
}
export const useClaim = () => useSyncExternalStore(subscribe, read, () => null);
