import { NextResponse } from 'next/server';
import { getSessionUser, noStore, sameOrigin } from '@/lib/session';
import { createAdminClient } from '@/lib/supabase/admin';
import { createCheckout, dokuConfigured } from '@/lib/doku';
import { dokuEnabled } from '@/lib/payments';
import { isOrderNumber, ONLINE_PAY_MAX_AMOUNT } from '@/lib/orders';
import { siteUrl } from '@/lib/site';
import { createFintarCheckout, fintarEnabledFor } from '@/lib/fintar';
import { FINTAR_BANKS, fintarDeliveryDate, fintarFee, fintarFromRef, fintarInfo, fintarNeedsDelivery, FINTAR_MAX, FINTAR_VA_MIN, isFintarBank, isFintarMethod, parseFintarBill, type FintarBill, type FintarMethod } from '@/lib/fees';
import { amountToPay, channelFromRef, channelInfo, isPayChannel, QRIS_MAX, serviceFee } from '@/lib/fees';

export const dynamic = 'force-dynamic';
const MAX_ATTEMPTS = 8;
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: noStore });

/**
 * Buat (atau ambil ulang) halaman bayar DOKU Checkout untuk sebuah pesanan.
 * Nominal SELALU dari database + biaya layanan metode bayar (lib/fees.ts). Browser hanya mengirim nomor pesanan & metode bayar.
 * Link bayar disimpan di kolom payment_qr_url (nama kolom lama, isinya sekarang URL halaman bayar DOKU).
 */
export async function POST(request: Request, { params }: { params: Promise<{ nomor: string }> }) {
  if (!sameOrigin(request)) return json({ error: 'Permintaan tidak valid.' }, 403);
  const { nomor } = await params;
  if (!isOrderNumber(nomor)) return json({ error: 'Pesanan tidak ditemukan.' }, 404);
  const body = await request.json().catch(() => ({})) as { channel?: unknown; bank?: unknown };
  const { supabase, user } = await getSessionUser();
  if (!supabase || !user) return json({ error: 'Sesi login habis. Silakan masuk lagi.' }, 401);
  if (body.channel === 'fintar') return payWithFintar(nomor, supabase, user, 'fintar_qris');
  if (isFintarMethod(body.channel)) return payWithFintar(nomor, supabase, user, body.channel, body.bank);
  if (!isPayChannel(body.channel)) return json({ error: 'Pilih metode pembayaran dulu.' }, 400);
  const channel = body.channel;
  const info = channelInfo(channel);
  const admin = createAdminClient();
  if (!admin || !dokuConfigured() || !dokuEnabled()) return json({ error: 'Pembayaran online belum aktif. Transfer manual ke rekening di halaman pesanan, lalu konfirmasi ke admin lewat WhatsApp.' }, 503);

  // Dibaca dengan sesi customer → RLS menjamin ini pesanannya sendiri
  const { data: own } = await supabase.from('orders').select('id').eq('order_number', nomor).eq('user_id', user.id).maybeSingle();
  if (!own) return json({ error: 'Pesanan tidak ditemukan.' }, 404);

  const { data: o } = await admin.from('orders')
    .select('id,order_number,status,payment_status,payment_method,total,payment_attempt,payment_ref,payment_qr_url,payment_expires_at,customer_name,customer_email,customer_phone')
    .eq('id', own.id).single();
  if (!o) return json({ error: 'Pesanan tidak ditemukan.' }, 404);
  if (o.status !== 'pending_payment' || o.payment_status === 'paid') return json({ error: 'Pesanan ini sudah tidak menunggu pembayaran.' }, 409);
  if (o.payment_method !== 'qris') return json({ error: 'Pesanan ini dibayar lewat admin. Hubungi kami lewat WhatsApp.' }, 409);
  const total = Math.round(Number(o.total));
  if (!(total > 0)) return json({ error: 'Total pesanan tidak valid.' }, 409);
  if (total > ONLINE_PAY_MAX_AMOUNT) return json({ error: 'Total di atas batas pembayaran online. Pembayaran lewat transfer bank, hubungi admin.' }, 409);
  const fee = serviceFee(channel, total);
  const amount = amountToPay(channel, total);
  if (channel === 'qris' && amount > QRIS_MAX) return json({ error: 'QRIS maksimal Rp 10.000.000 per transaksi. Pilih Virtual Account atau minimarket.' }, 409);

  // Link yang masih aktif dipakai ulang (klik ganda / refresh tidak membuat tagihan baru)
  const now = new Date();
  // (hanya kalau metode bayarnya sama; ganti metode = tagihan baru)
  if (o.payment_status === 'pending' && o.payment_qr_url && o.payment_expires_at && channelFromRef(o.payment_ref) === channel && new Date(o.payment_expires_at).getTime() - now.getTime() > 60_000) {
    return json({ pay_url: o.payment_qr_url, expires_at: o.payment_expires_at, channel, fee, amount });
  }
  if (o.payment_attempt >= MAX_ATTEMPTS) return json({ error: 'Terlalu banyak percobaan bayar untuk pesanan ini. Hubungi admin lewat WhatsApp.' }, 429);

  // Kunci percobaan ini: hanya satu request yang boleh menaikkan payment_attempt dari nilai lama
  const attempt = o.payment_attempt + 1;
  const ref = `${o.order_number}-${attempt}${info.code}`;
  const { data: locked } = await admin.from('orders')
    .update({ payment_attempt: attempt, payment_ref: ref, payment_status: 'pending', payment_qr_url: null, payment_qr_string: null, payment_expires_at: null })
    .eq('id', o.id).eq('payment_attempt', o.payment_attempt).eq('status', 'pending_payment').neq('payment_status', 'paid').select('id');
  if (!locked?.length) return json({ error: 'Pembayaran sedang diproses. Tunggu beberapa detik lalu muat ulang halaman.' }, 409);

  try {
    const r = await createCheckout({
      invoice: ref,
      amount,
      methods: info.types,
      returnUrl: `${siteUrl}/akun/pesanan/${o.order_number}`,
      customer: { id: user.id, name: o.customer_name, email: o.customer_email, phone: o.customer_phone },
    });
    if (!r.ok || !r.url) {
      console.error('[doku] checkout gagal', ref, r.httpStatus, r.errors);
      await admin.from('orders').update({ payment_status: 'failed' }).eq('id', o.id).eq('payment_ref', ref);
      await admin.from('payment_events').insert({ order_id: o.id, payment_ref: ref, transaction_status: 'checkout_failed', source: 'charge', payload: { http_status: r.httpStatus, errors: r.errors } });
      return json({ error: `Gagal membuat halaman pembayaran ${info.label}. Coba metode lain, atau hubungi admin lewat WhatsApp.` }, 502);
    }
    const expires = r.expiresAt.toISOString();
    await admin.from('orders').update({ payment_transaction_id: r.tokenId, payment_qr_url: r.url, payment_expires_at: expires }).eq('id', o.id).eq('payment_ref', ref);
    return json({ pay_url: r.url, expires_at: expires, channel, fee, amount });
  } catch (e) {
    console.error('[doku] checkout error', ref, e instanceof Error ? e.message : e);
    await admin.from('orders').update({ payment_status: 'failed' }).eq('id', o.id).eq('payment_ref', ref);
    return json({ error: 'Layanan pembayaran sedang tidak bisa dihubungi. Coba lagi sebentar lagi.' }, 502);
  }
}

type Session = Awaited<ReturnType<typeof getSessionUser>>;

/**
 * Tagihan Fintar (lib/fintar.ts) yang dibayar LANGSUNG di halaman pesanan kita: QRIS (string QR) atau nomor Virtual Account per bank.
 * Halaman bayar Fintar tidak dipakai (link-nya tetap disimpan di payment_qr_url, dipakai untuk simulasi sandbox).
 * Biaya Fintar ditanggung pembeli (fee_bearer customer, dihitung Fintar). Nomor tagihan diakhiri F + kode metode (FQ / FV).
 */
async function payWithFintar(nomor: string, supabase: NonNullable<Session['supabase']>, user: NonNullable<Session['user']>, method: FintarMethod, bankIn?: unknown) {
  const info = fintarInfo(method);
  const bank = method === 'fintar_va' ? (isFintarBank(bankIn) ? bankIn : null) : null;
  if (method === 'fintar_va' && !bank) return json({ error: 'Pilih bank Virtual Account dulu.' }, 400);
  if (!fintarEnabledFor(user.email)) return json({ error: 'Metode pembayaran ini tidak tersedia.' }, 403);
  const admin = createAdminClient();
  if (!admin) return json({ error: 'Pembayaran online belum aktif. Hubungi admin lewat WhatsApp.' }, 503);
  const { data: own } = await supabase.from('orders').select('id').eq('order_number', nomor).eq('user_id', user.id).maybeSingle();
  if (!own) return json({ error: 'Pesanan tidak ditemukan.' }, 404);
  const { data: o } = await admin.from('orders')
    .select('id,order_number,status,payment_status,payment_method,total,payment_attempt,payment_ref,payment_qr_url,payment_qr_string,payment_expires_at,customer_name,customer_email,customer_phone,order_items(product_name,color_name,motif_name,size_name,unit_price,qty)')
    .eq('id', own.id).single();
  if (!o) return json({ error: 'Pesanan tidak ditemukan.' }, 404);
  if (o.status !== 'pending_payment' || o.payment_status === 'paid') return json({ error: 'Pesanan ini sudah tidak menunggu pembayaran.' }, 409);
  if (o.payment_method !== 'qris') return json({ error: 'Pesanan ini dibayar lewat admin. Hubungi kami lewat WhatsApp.' }, 409);
  const total = Math.round(Number(o.total));
  if (!(total > 0)) return json({ error: 'Total pesanan tidak valid.' }, 409);
  if (method === 'fintar_qris' && total + fintarFee(method, total) > QRIS_MAX) return json({ error: 'QRIS maksimal Rp 10.000.000 per transaksi. Pilih Virtual Account.' }, 409);
  if (total + fintarFee(method, total) > FINTAR_MAX) return json({ error: 'Pembayaran online maksimal Rp 10.000.000 per transaksi. Transfer manual ke rekening di halaman pesanan.' }, 409);
  if (method === 'fintar_va' && total + fintarFee(method, total) < FINTAR_VA_MIN) return json({ error: 'Virtual Account minimal Rp 10.000. Pilih QRIS.' }, 409);

  const now = Date.now();
  // Tagihan yang masih aktif dengan metode (dan bank) yang sama dipakai ulang
  const prev = parseFintarBill(o.payment_qr_string);
  if (o.payment_status === 'pending' && prev && o.payment_expires_at && fintarFromRef(o.payment_ref) === method && prev.method === method && (!bank || prev.bankCode === bank) && new Date(o.payment_expires_at).getTime() - now > 60_000) {
    return json({ bill: prev, expires_at: o.payment_expires_at, channel: method });
  }
  if (o.payment_attempt >= MAX_ATTEMPTS) return json({ error: 'Terlalu banyak percobaan bayar untuk pesanan ini. Hubungi admin lewat WhatsApp.' }, 429);

  const attempt = o.payment_attempt + 1;
  const ref = `${o.order_number}-${attempt}F${info.code}`;
  const { data: locked } = await admin.from('orders')
    .update({ payment_attempt: attempt, payment_ref: ref, payment_status: 'pending', payment_qr_url: null, payment_qr_string: null, payment_expires_at: null })
    .eq('id', o.id).eq('payment_attempt', o.payment_attempt).eq('status', 'pending_payment').neq('payment_status', 'paid').select('id');
  if (!locked?.length) return json({ error: 'Pembayaran sedang diproses. Tunggu beberapa detik lalu muat ulang halaman.' }, 409);

  type Item = { product_name: string; color_name: string | null; motif_name: string | null; size_name: string | null; unit_price: number | string; qty: number };
  // Bonus voucher (Rp 0) tidak dikirim sebagai baris tagihan; diskon voucher persen sudah ada di unit_price.
  const lines = ((o.order_items ?? []) as Item[]).filter(i => Number(i.unit_price) > 0).map(i => ({
    name: [i.product_name, i.color_name, i.motif_name, i.size_name].filter(Boolean).join(' - '),
    price: Number(i.unit_price), quantity: i.qty,
  }));
  const itemsSum = lines.reduce((a, i) => a + Math.round(i.price) * i.quantity, 0);
  if (total > itemsSum) lines.push({ name: 'Ongkos kirim', price: total - itemsSum, quantity: 1 });

  try {
    const r = await createFintarCheckout({
      ref, orderNumber: o.order_number, amount: total, items: lines, methods: bank ? [bank] : info.methods,
      ...(fintarNeedsDelivery(total + fintarFee(method, total)) ? { deliveryDate: fintarDeliveryDate() } : {}),
      returnUrl: `${siteUrl}/akun/pesanan/${o.order_number}`,
      customer: { name: o.customer_name, email: o.customer_email || user.email || '', phone: o.customer_phone },
    });
    const pay = r.payment;
    const bill: FintarBill | null = !pay ? null
      : method === 'fintar_qris' && pay.qr_string ? { method, type: 'qr', qr: pay.qr_string, amount: r.amount }
      : method === 'fintar_va' && pay.payment_code ? { method, type: 'va', code: pay.payment_code, bankCode: bank!, bank: pay.bank || FINTAR_BANKS.find(b => b.code === bank)?.label, amount: r.amount }
      : null;
    if (!r.ok || !r.url || !bill) {
      console.error('[fintar] checkout gagal', ref, r.httpStatus, r.errors);
      await admin.from('orders').update({ payment_status: 'failed' }).eq('id', o.id).eq('payment_ref', ref);
      await admin.from('payment_events').insert({ order_id: o.id, payment_ref: ref, transaction_status: 'checkout_failed', source: 'charge', payload: { gateway: 'fintar', http_status: r.httpStatus, errors: r.errors } });
      return json({ error: 'Gagal membuat halaman pembayaran Fintar. Coba lagi, atau hubungi admin lewat WhatsApp.' }, 502);
    }
    const expires = r.expiresAt.toISOString();
    await admin.from('orders').update({ payment_transaction_id: r.id, payment_qr_url: r.url, payment_qr_string: JSON.stringify(bill), payment_expires_at: expires }).eq('id', o.id).eq('payment_ref', ref);
    return json({ bill, expires_at: expires, channel: method });
  } catch (e) {
    console.error('[fintar] checkout error', ref, e instanceof Error ? e.message : e);
    await admin.from('orders').update({ payment_status: 'failed' }).eq('id', o.id).eq('payment_ref', ref);
    return json({ error: 'Layanan pembayaran sedang tidak bisa dihubungi. Coba lagi sebentar lagi.' }, 502);
  }
}
