import { describe, expect, it } from 'vitest';
import { medicationKeys } from './medication-keys';

describe('medicationKeys', () => {
  it('builds medication keys scoped to a patient', () => {
    expect(medicationKeys.all).toEqual(['medications']);
    expect(medicationKeys.patient('patient-1')).toEqual([
      'medications',
      'patient-1',
    ]);
  });
});
