import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Bagus-Bagus',
    short_name: 'Bagus-Bagus',
    description: 'Supplier goodie bag spunbond, paperbag, dan coolerbag. Ready stock dan custom.',
    start_url: '/',
    display: 'standalone',
    // Sama dengan --canvas di app/theme.css dan themeColor di app/layout.tsx
    background_color: '#FFFFFF',
    theme_color: '#FFFFFF',
    lang: 'id',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/apple-icon', sizes: '180x180', type: 'image/png' },
      { src: '/logo.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
