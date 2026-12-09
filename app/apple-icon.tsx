import { ImageResponse } from 'next/og';
import { LOGO_BB_PATH, LOGO_BB_TRANSFORM, LOGO_BLUE, LOGO_HANDLE_PATH, LOGO_TILE_PATH } from '@/lib/logo';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

/** Home-screen icon: the blue "BB" tile on white (same as app/icon.svg). */
export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff' }}>
      <svg width="132" height="132" viewBox="0 0 40 40" fill="none">
        <path d={LOGO_TILE_PATH} fill={LOGO_BLUE} />
        <path d={LOGO_HANDLE_PATH} stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        <path d={LOGO_BB_PATH} transform={LOGO_BB_TRANSFORM} fill="#fff" fillRule="evenodd" />
      </svg>
    </div>,
    size,
  );
}
