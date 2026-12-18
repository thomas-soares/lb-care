import { describe, expect, it } from 'vitest';
import manifest from './manifest';

describe('web app manifest', () => {
  it('provides install metadata, theme colors, and a maskable icon', () => {
    expect(manifest()).toEqual({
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
    });
  });
});
