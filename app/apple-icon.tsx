import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

/** Ikon saat website disimpan ke layar utama HP: monogram "TJE" putih di atas hitam (sama dengan app/icon.svg). */
export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#111318', color: '#fff', fontSize: 64, fontWeight: 800, letterSpacing: -3 }}>
      TJE
    </div>,
    size,
  );
}
