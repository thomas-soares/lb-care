import { describe, expect, it } from 'vitest';
import { getSafeRedirectPath } from './safe-redirect';

describe('getSafeRedirectPath', () => {
  it('keeps redirects on the current origin', () => {
    expect(getSafeRedirectPath('/today?view=day', 'https://example.com')).toBe(
      '/today?view=day',
    );
  });

  it.each([
    'https://attacker.example',
    '//attacker.example',
    '/\\attacker.example',
  ])('rejects external redirect %s', (target) => {
    expect(getSafeRedirectPath(target, 'https://example.com')).toBe('/today');
  });
});
