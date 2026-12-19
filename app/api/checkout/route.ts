import { NextResponse } from 'next/server';
import { getSessionUser, noStore, sameOrigin } from '@/lib/session';
import { createAdminClient } from '@/lib/supabase/admin';
import { isOrderNumber } from '@/lib/orders';
import { money } from '@/lib/format';
import { billableKg, matchProvince, optionCourierText, PICKUP_ID, pickupOption, weightGrams } from '@/lib/shipping';
import { getShipSettings, quoteShipping } from '@/lib/shipping-server';
import { onlinePayReady } from '@/lib/payments';
import { fintarEnabledFor } from '@/lib/fintar';
import { cleanVoucherCode, VOUCHER_CODE_RE } from '@/lib/vouchers';

export const dynamic = 'force-dynamic';
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: noStore });
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/**
 * Buat pesanan + ongkir otomatis.
 *
 * 1. Barang, harga, dan stok diproses fungsi database create_order() dengan sesi customer (RLS tetap berlaku).
 * 2. Ongkir dihitung ULANG di sini dari jumlah pcs yang dikirim ke database dan tujuan yang dipilih,
 *    lalu ditulis ke pesanan (total = subtotal + ongkir dihitung trigger database).
 * Browser tidak bisa menentukan nominal ongkir sendiri.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: 'Permintaan tidak valid.' }, 403);
  const { supabase, user } = await getSessionUser();
  if (!supabase || !user) return json({ error: 'Sesi login habis. Silakan masuk lagi.' }, 401);

  let body: { items?: unknown; shipping?: Record<string, unknown>; dest?: Record<string, unknown>; option?: unknown; voucher?: unknown };
  try { body = await request.json(); } catch { return json({ error: 'Data tidak valid.' }, 400); }

  const items = Array.isArray(body.items) ? body.items.slice(0, 20).map(raw => {
    const i = (raw ?? {}) as Record<string, unknown>;
    return { product_id: str(i.product_id, 64), color: str(i.color, 80) || null, motif: str(i.motif, 80) || null, size: str(i.size, 80) || null, qty: Math.floor(Number(i.qty)) };
  }) : [];
  if (!items.length) return json({ error: 'Keranjang masih kosong.' }, 400);
  if (items.some(i => !(i.qty > 0 && i.qty <= 100000))) return json({ error: 'Jumlah barang tidak valid.' }, 400);
  const pcs = items.reduce((a, i) => a + i.qty, 0);

  const s = body.shipping ?? {};
  const province = str(body.dest?.province, 60);
  const destId = str(body.dest?.id, 12) || undefined;
  const destLabel = str(body.dest?.label, 160);
  const optionId = str(body.option, 80);
  const shipSettings = await getShipSettings();
  const pickup = optionId === PICKUP_ID;
  if (pickup && !shipSettings.pickup.enabled) return json({ error: 'Ambil di tempat sedang tidak tersedia. Pilih layanan pengiriman lain.', code: 'ship_changed' }, 409);
  if (!pickup && !province) return json({ error: 'Pilih provinsi / kecamatan tujuan untuk menghitung ongkir.' }, 400);

  // Ongkir dihitung di server (sumber kebenaran). Ambil di tempat = Rp 0.
  const quote = pickup ? { source: 'table' as const, kg: billableKg(weightGrams(pcs)), options: [pickupOption(shipSettings)] } : await quoteShipping({ province, id: destId }, pcs, shipSettings);
  const chosen = quote?.options.find(o => o.id === optionId);
  if (!quote || !chosen) return json({ error: 'Ongkir untuk tujuan ini berubah. Pilih ulang layanan pengiriman.', code: 'ship_changed' }, 409);

  const city = str(s.city, 60);
  const cityFull = !province || city.toLowerCase().includes(province.toLowerCase()) ? city : `${city}, ${province}`.slice(0, 60);
  const address = str(s.address, 300);
  const addressFull = destLabel && !address.toLowerCase().includes(destLabel.toLowerCase()) ? `${address}\n${destLabel}`.slice(0, 300) : address;
  const admin = createAdminClient();
  const shipLine = `[Ongkir ${chosen.label} ${money(chosen.cost)}, berat ${quote.kg} kg]`;
  const notes = str(s.notes, 500);

  // Kode voucher (opsional): dicek & dipasang database dalam transaksi yang sama dengan pembuatan pesanan
  const voucher = cleanVoucherCode(body.voucher);
  if (voucher && !VOUCHER_CODE_RE.test(voucher)) return json({ error: 'Kode voucher tidak ditemukan atau sudah tidak berlaku.', code: 'voucher' }, 422);
  const orderArgs = {
    p_items: items,
    p_shipping: {
      name: str(s.name, 80), phone: str(s.phone, 20).replace(/[^\d+]/g, ''), company: str(s.company, 80),
      address: addressFull, city: cityFull, postal_code: str(s.postal_code, 5),
      // Tarif kurir langsung (API) tanpa secret key tidak bisa ditulis otomatis → dicatat agar admin tinggal menyalin.
      // Tarif tabel dipasang database lewat apply_table_shipping di bawah.
      notes: admin || quote.source === 'table' ? notes : `${notes}${notes ? '\n' : ''}${shipLine}`.slice(0, 500),
    },
  };
  const { data, error } = voucher
    ? await supabase.rpc('create_order_voucher', { ...orderArgs, p_voucher: voucher })
    : await supabase.rpc('create_order', orderArgs);
  if (error) {
    if (voucher && error.code !== 'P0001') console.error('[checkout] create_order_voucher gagal', error.message);
    const msg = error.code === 'P0001' ? error.message : /jwt|not authenticated|401/i.test(error.message) ? 'Sesi login habis. Silakan masuk lagi.' : 'Pesanan gagal dibuat. Coba lagi, atau hubungi admin lewat WhatsApp.';
    return json({ error: msg }, error.code === 'P0001' ? 422 : 500);
  }
  const no = (data as { order_number?: string } | null)?.order_number;
  if (!isOrderNumber(no)) return json({ error: 'Pesanan gagal dibuat. Coba lagi sebentar lagi.' }, 500);

  let shippingSaved = false;
  if (admin) {
    const { data: upd, error: e2 } = await admin.from('orders')
      .update({ shipping_cost: chosen.cost, courier: optionCourierText(chosen), payment_method: onlinePayReady() || fintarEnabledFor(user.email) ? 'qris' : 'manual' })
      .eq('order_number', no).eq('user_id', user.id).eq('status', 'pending_payment').select('id');
    shippingSaved = !e2 && !!upd?.length;
    if (!shippingSaved) {
      console.error('[checkout] gagal menyimpan ongkir', no, e2?.message);
      await admin.from('orders').update({ admin_note: shipLine }).eq('order_number', no);
    }
  }
  // Tanpa secret key: ongkir tarif tabel dihitung & dipasang oleh database sendiri (supabase/shipping.sql),
  // jadi total pesanan tetap langsung termasuk ongkir.
  if (!shippingSaved && quote.source === 'table' && !pickup) {
    const { data: ap, error: e3 } = await supabase.rpc('apply_table_shipping', { p_order_number: no, p_province: matchProvince(province) ?? province, p_option: chosen.id });
    shippingSaved = !e3 && !!(ap as { shipping_cost?: number } | null)?.shipping_cost;
    if (e3) console.error('[checkout] apply_table_shipping gagal', no, e3.message);
  }

  // Simpan alamat sebagai default pesanan berikutnya (gagal pun tidak masalah)
  await supabase.from('profiles').upsert({
    id: user.id, full_name: str(s.name, 80), phone: str(s.phone, 20).replace(/[^\d+]/g, ''), company: str(s.company, 80),
    address, city, postal_code: str(s.postal_code, 10),
  });

  return json({ order_number: no, shipping_saved: shippingSaved });
}
