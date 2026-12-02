import { ImageResponse } from 'next/og';
import { LOGO_BAG_PATH, LOGO_BB_PATH, LOGO_BLUE, LOGO_HANDLE_PATH } from '@/lib/logo';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

/** Ikon saat website disimpan ke layar utama HP: logo tas "BB" biru di atas putih (sama dengan app/icon.svg). */
export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff' }}>
      <svg width="132" height="132" viewBox="0 0 40 40" fill="none">
        <path d={LOGO_HANDLE_PATH} stroke={LOGO_BLUE} strokeWidth="3.4" strokeLinecap="round" />
        <path d={LOGO_BAG_PATH} fill={LOGO_BLUE} />
        <path d="M6.9 18.2h26.2" stroke="#fff" strokeOpacity=".35" strokeWidth="1" />
        <path d={LOGO_BB_PATH} fill="#fff" fillRule="evenodd" />
      </svg>
    </div>,
    size,
  );
}
