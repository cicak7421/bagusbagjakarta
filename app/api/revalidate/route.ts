import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { noStore, requireAdmin, sameOrigin } from '@/lib/session';

export const dynamic = 'force-dynamic';

/**
 * Dipanggil panel admin setelah menyimpan: halaman publik yang di-cache langsung dibuat ulang,
 * jadi perubahan produk/pengaturan tampil saat itu juga (tanpa menunggu 5 menit).
 * Hanya admin yang boleh memicunya.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'forbidden' }, { status: 403, headers: noStore });
  const auth = await requireAdmin();
  if (!auth.ok) return NextResponse.json({ error: auth.status === 401 ? 'unauthorized' : 'forbidden' }, { status: auth.status, headers: noStore });
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true }, { headers: noStore });
}
