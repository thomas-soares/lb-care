import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'LB Care — Gestão de Cuidados',
    short_name: 'LB Care',
    description: 'Organização diária dos cuidados com quem você ama.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f5f3ec',
    theme_color: '#115e59',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  };
}
