import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/play',
    name: 'Matchroom Backgammon',
    short_name: 'Matchroom',
    description: 'Competitive backgammon with fictional opponents and local career progression.',
    start_url: '/play',
    scope: '/',
    display: 'standalone',
    background_color: '#171410',
    theme_color: '#171410',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
