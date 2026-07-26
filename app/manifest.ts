import type { MetadataRoute } from 'next';
import { themes } from '@/lib/themes';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'KhmerType — ការប្រលងវាយអក្សរខ្មែរ',
    short_name: 'KhmerType',
    description:
      'A typing speed test for the Khmer script. Practice and improve your Khmer keyboard typing skills.',
    start_url: '/',
    display: 'standalone',
    background_color: themes['khmer-night']['--bg-primary'],
    theme_color: themes['khmer-night']['--bg-primary'],
    lang: 'km',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
