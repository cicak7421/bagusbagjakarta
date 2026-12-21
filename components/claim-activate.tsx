'use client';
import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { saveClaim } from '@/lib/claim';

/** Pasang kode klaim ke browser begitu halaman /klaim dibuka, supaya keranjang & checkout langsung tahu. */
export default function ClaimActivate({ code, title, min, image, endsAt }: { code: string; title: string; min: number; image: string; endsAt: string | null }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    saveClaim({ code, title, min_subtotal: min, image_url: image, ends_at: endsAt });
    setDone(true);
  }, [code, title, min, image, endsAt]);
  return (
    <p className={done ? 'claim-chip is-on' : 'claim-chip'} role="status">
      <CheckCircle2 size={16} aria-hidden="true" />
      {done ? <>Kode <b>{code}</b> sudah terpasang otomatis</> : <>Memasang kode <b>{code}</b>…</>}
    </p>
  );
}
