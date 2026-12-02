/** Username untuk login: huruf kecil, angka, titik, garis bawah; 3–20 karakter (sama dengan supabase/usernames.sql). */
export const USERNAME_RE = /^[a-z0-9_.]{3,20}$/;

/** Rapikan ketikan jadi format username (huruf kecil, buang karakter lain). */
export const cleanUsername = (s: string) => s.trim().toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9_.]/g, '').slice(0, 20);

/** Pesan kalau format username belum benar, atau '' kalau sudah benar. */
export function usernameProblem(u: string) {
  if (u.length < 3) return 'Username minimal 3 karakter.';
  if (!USERNAME_RE.test(u)) return 'Username hanya boleh huruf kecil, angka, titik, dan garis bawah.';
  return '';
}
