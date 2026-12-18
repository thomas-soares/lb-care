import { describe, expect, it } from 'vitest';
import { getSafeRedirectPath } from './safe-redirect';

describe('getSafeRedirectPath', () => {
  it('uses the today route when no destination is requested', () => {
    expect(getSafeRedirectPath(null, 'https://example.com')).toBe('/today');
  });

  it('keeps redirects on the current origin', () => {
    expect(getSafeRedirectPath('/today?view=day', 'https://example.com')).toBe(
      '/today?view=day',
    );
  });

  it('preserves the destination path, query, and fragment', () => {
    expect(
      getSafeRedirectPath('/patient?id=42#details', 'https://example.com'),
    ).toBe('/patient?id=42#details');
  });

  it.each([
    'https://attacker.example',
    '//attacker.example',
    '/\\attacker.example',
  ])('rejects external redirect %s', (target) => {
    expect(getSafeRedirectPath(target, 'https://example.com')).toBe('/today');
  });

  it('falls back when the current origin is invalid', () => {
    expect(getSafeRedirectPath('/today', 'invalid-origin')).toBe('/today');
  });
});
