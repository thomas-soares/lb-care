import { describe, expect, it } from 'vitest';
import { observationKeys } from './observation-keys';

describe('observationKeys', () => {
  it('builds observation keys scoped to a patient', () => {
    expect(observationKeys.all).toEqual(['observations']);
    expect(observationKeys.patient('patient-1')).toEqual([
      'observations',
      'patient-1',
    ]);
  });
});
