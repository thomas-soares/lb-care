import { describe, expect, it } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('combines conditional classes and resolves conflicting Tailwind utilities', () => {
    expect(cn('px-2 text-sm', false && 'hidden', ['bg-white'], 'px-4')).toBe(
      'text-sm bg-white px-4',
    );
  });

  it('accepts object conditions and omits false values', () => {
    expect(cn({ 'font-medium': true, hidden: false }, undefined)).toBe(
      'font-medium',
    );
  });
});
