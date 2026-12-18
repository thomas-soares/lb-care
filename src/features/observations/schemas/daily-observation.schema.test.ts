import { describe, expect, it } from 'vitest';
import { dailyObservationSchema } from './daily-observation.schema';

const validObservation = {
  date: '2026-12-17',
  shift: 'M',
  mood: '  Calm  ',
  lucidity: 'Alert',
  notes: '  No relevant changes.  ',
};

describe('dailyObservationSchema', () => {
  it('accepts observations with or without a selected shift', () => {
    for (const shift of ['', 'M', 'T', 'N', 'Md'] as const) {
      expect(
        dailyObservationSchema.safeParse({ ...validObservation, shift })
          .success,
      ).toBe(true);
    }
  });

  it('trims free text and rejects an empty date or invalid shift', () => {
    const parsed = dailyObservationSchema.safeParse(validObservation);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.mood).toBe('Calm');
      expect(parsed.data.notes).toBe('No relevant changes.');
    }

    expect(
      dailyObservationSchema.safeParse({ ...validObservation, date: '' })
        .success,
    ).toBe(false);
    expect(
      dailyObservationSchema.safeParse({ ...validObservation, shift: 'X' })
        .success,
    ).toBe(false);
  });

  it('rejects notes beyond the supported length', () => {
    expect(
      dailyObservationSchema.safeParse({
        ...validObservation,
        notes: 'x'.repeat(4001),
      }).success,
    ).toBe(false);
  });
});
